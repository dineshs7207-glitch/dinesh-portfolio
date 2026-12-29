using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace Ziva
{
    /// <summary>What an order did. `Asks` means that nothing was done yet, because the owner has to say yes first.</summary>
    public class Result
    {
        public bool ok;
        public string problem, asks, name, text, title;
        public List<Mark> marks;
        public static Result Fine(string name = null) => new Result { ok = true, name = name };
        public static Result Problem(string what) => new Result { problem = what };
        public static Result Ask(string kind, string name) => new Result { asks = kind, name = name };
    }
    /// <summary>Something that can be clicked. Places are parts of the screen, from 0 to 1, so that no side has to know the other's size.</summary>
    public class Mark
    {
        public int n;
        public string name;
        public double x, y, w, h;
    }
    public class Order
    {
        public string id, act, text, key;
        public double x, y;
        public int n, amount;
        /// <summary>The owner said yes, or did it by hand.</summary>
        public bool sure;
    }
    public class Answer
    {
        public List<Order> orders;
        public bool watch;
        public string token, message;
    }
    public interface IHands
    {
        Result Do(Order order);
        /// <summary>The screen as a JPEG, or null when it looks the same as last time.</summary>
        byte[] Look(bool always);
    }

    /// <summary>
    /// The line to the admin. This side always calls: nothing on the internet can call the laptop, and while the owner has
    /// not let Ziva in there is no line at all.
    /// </summary>
    public class Link
    {
        readonly string home;
        readonly string keyFile;
        readonly IHands hands;
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 4 * 1024 * 1024 };
        string token;
        int round;
        HttpWebRequest waiting;
        DateTime watchedUntil;
        DateTime lastOrder;

        /// <summary>What to show: she is there, what she does, or what went wrong.</summary>
        public event Action<string> Says = delegate { };
        public event Action<string> Ended = delegate { };
        public bool Paired => token != null;
        public bool On { get; private set; }

        public Link(string home, string folder, IHands hands)
        {
            this.home = home;
            this.hands = hands;
            keyFile = Path.Combine(folder, "key");
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            ServicePointManager.DefaultConnectionLimit = 6;
            try
            {
                // Locked by Windows to this person on this laptop: a copy of the file is worth nothing elsewhere.
                if (File.Exists(keyFile)) token = Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(keyFile), null, DataProtectionScope.CurrentUser));
            }
            catch (Exception) { token = null; }
        }

        public void Pair(string code, string name)
        {
            var answer = Send<Answer>("pair", new { code, name }, 20);
            token = answer.token;
            Directory.CreateDirectory(Path.GetDirectoryName(keyFile));
            File.WriteAllBytes(keyFile, ProtectedData.Protect(Encoding.UTF8.GetBytes(token), null, DataProtectionScope.CurrentUser));
        }
        public void Forget()
        {
            Stop(null);
            token = null;
            File.Delete(keyFile);
        }

        public void Start()
        {
            if (On || token == null) return;
            On = true;
            lastOrder = DateTime.UtcNow;
            var mine = ++round;
            new Thread(() => Listen(mine)) { IsBackground = true }.Start();
            new Thread(() => Show(mine)) { IsBackground = true }.Start();
        }
        public void Stop(string why)
        {
            if (!On) return;
            On = false;
            round++;
            try { waiting?.Abort(); } catch (Exception) { }
            Ended(why);
            // Tells the other side at once, so that the admin doesn't show a laptop that is gone.
            ThreadPool.QueueUserWorkItem(_ => { try { Send<Answer>("bye", new { }, 5); } catch (Exception) { } });
        }

        bool Mine(int which) => On && which == round;

        void Listen(int which)
        {
            var results = new List<object>();
            var failed = 0;
            while (Mine(which))
            {
                try
                {
                    var answer = Send<Answer>("next", new { results }, 40, true);
                    results.Clear();
                    if (failed > 0) Says("Ziva is connected");
                    failed = 0;
                    if (answer.watch) watchedUntil = DateTime.UtcNow.AddSeconds(35);
                    foreach (var order in answer.orders ?? new List<Order>())
                    {
                        if (!Mine(which)) return;
                        lastOrder = DateTime.UtcNow;
                        Result result;
                        try { result = hands.Do(order); }
                        catch (Exception) { result = Result.Problem("failed"); }
                        results.Add(new { order.id, result });
                        // What she did, for the owner in front of the laptop. Never what was typed.
                        if (result.ok) Says(Told(order, result));
                    }
                    if (DateTime.UtcNow - lastOrder > TimeSpan.FromHours(1)) Stop("She left, because nothing happened for an hour.");
                }
                catch (WebException error)
                {
                    if (!Mine(which)) return;
                    if ((error.Response as HttpWebResponse)?.StatusCode == HttpStatusCode.Unauthorized)
                    {
                        Stop("This laptop was removed in the admin. Connect it again with a new code.");
                        token = null;
                        File.Delete(keyFile);
                        return;
                    }
                    if (++failed == 2) Says("No connection. Trying again.");
                    Thread.Sleep(Math.Min(15, 1 << Math.Min(failed, 4)) * 1000);
                }
            }
        }
        static string Told(Order order, Result result)
        {
            var name = result.name;
            switch (order.act)
            {
                case "open": case "address": return "Ziva opened " + (name ?? "something");
                case "click": return name == null ? "Ziva clicked" : "Ziva clicked " + name;
                case "type": return "Ziva typed something";
                case "read": case "look": return "Ziva looked at the screen";
                default: return "Ziva is connected";
            }
        }

        /// <summary>The picture of the screen leaves the laptop only while somebody looks at it in the admin.</summary>
        void Show(int which)
        {
            var fresh = true;
            while (Mine(which))
            {
                if (DateTime.UtcNow > watchedUntil) { fresh = true; Thread.Sleep(150); continue; }
                var begun = DateTime.UtcNow;
                try
                {
                    var picture = hands.Look(fresh);
                    if (picture != null)
                    {
                        fresh = false;
                        if (!Send<Answer>("screen", picture, 15).watch) watchedUntil = DateTime.MinValue;
                    }
                }
                catch (Exception) { fresh = true; Thread.Sleep(1000); }
                Thread.Sleep(Math.Max(40, 160 - (int)(DateTime.UtcNow - begun).TotalMilliseconds));
            }
        }

        T Send<T>(string path, object body, int seconds, bool wait = false)
        {
            var request = (HttpWebRequest)WebRequest.Create(home + "/api/laptop/" + path);
            request.Method = "POST";
            request.UserAgent = "Ziva on Windows";
            request.Timeout = request.ReadWriteTimeout = seconds * 1000;
            request.AllowAutoRedirect = false;
            var picture = body as byte[];
            request.ContentType = picture != null ? "image/jpeg" : "application/json";
            if (token != null) request.Headers["authorization"] = "Bearer " + token;
            if (wait) waiting = request;
            var bytes = picture ?? Encoding.UTF8.GetBytes(json.Serialize(body));
            using (var stream = request.GetRequestStream()) stream.Write(bytes, 0, bytes.Length);
            using (var response = (HttpWebResponse)request.GetResponse())
            using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8))
                return json.Deserialize<T>(reader.ReadToEnd());
        }
        /// <summary>What the admin said about a mistake, or something a person can act on.</summary>
        public string Reason(Exception error)
        {
            try
            {
                using (var reader = new StreamReader(((WebException)error).Response.GetResponseStream()))
                    return json.Deserialize<Answer>(reader.ReadToEnd()).message ?? "That did not work. Try again.";
            }
            catch (Exception) { return "No connection. Check your internet and try again."; }
        }
    }
}
