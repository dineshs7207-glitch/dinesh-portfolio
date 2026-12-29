using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Automation;
using System.Windows.Forms;

namespace Ziva
{
    /// <summary>The mouse, the keyboard and the eyes. It does single things a person could do, and has no way to run a command.</summary>
    public class Hands : IHands
    {
        /// <summary>Pays, sends, orders or deletes: needs a yes. In the four languages Ziva speaks.</summary>
        static readonly Regex Risky = new Regex(@"\b(pay|buy|purchase|order|checkout|check out|place|bid|donate|transfer|withdraw|send|submit|post|publish|tweet|reply|share|book|reserve|confirm|subscribe|unsubscribe|delete|remove|erase|discard|empty|format|uninstall|reset|sign out|log ?out|shut ?down|restart|pagar|comprar|enviar|publicar|eliminar|borrar|confirmar|reservar|suscribir)\b|भुगतान|खरीद|भेज|हटा|मिटा|పంపు|కొను|చెల్లించు|తొలగించు", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
        /// <summary>Whatever is typed into these runs as a command.</summary>
        static readonly Regex Terminal = new Regex("^(cmd|powershell|powershell_ise|pwsh|windowsterminal|wt|conhost|openconsole|bash|wsl|mintty|regedit|mmc)$", RegexOptions.IgnoreCase);
        static readonly Regex TerminalName = new Regex("command prompt|powershell|terminal|registry editor|\\bbash\\b|\\bubuntu\\b|\\bwsl\\b|^run$|task scheduler|computer management", RegexOptions.IgnoreCase);
        /// <summary>Enter only makes a new line or moves on in these.</summary>
        static readonly Regex Writing = new Regex("^(winword|notepad|excel|powerpnt|onenote|wordpad|code)$", RegexOptions.IgnoreCase);
        static readonly Regex Searching = new Regex("search|find|address|url|buscar|खोज|వెతుకు", RegexOptions.IgnoreCase);

        List<Mark> marks = new List<Mark>();
        byte[] last;

        public Result Do(Order order)
        {
            Result result;
            switch (order.act)
            {
                case "address": result = Address(order.text); break;
                case "open": result = OpenApp(order); break;
                case "click": result = Click(order, 1, false); break;
                case "double": result = Click(order, 2, false); break;
                case "right": result = Click(order, 1, true); break;
                case "type": result = Type(order); break;
                case "key": result = Key(order); break;
                case "scroll": result = Scroll(order.amount); break;
                case "switch": result = Switch(order.text); break;
                case "minimize": ShowWindow(GetForegroundWindow(), 6); result = Result.Fine(); break;
                case "maximize": ShowWindow(GetForegroundWindow(), 3); result = Result.Fine(); break;
                case "close": PostMessage(GetForegroundWindow(), 0x0010, IntPtr.Zero, IntPtr.Zero); result = Result.Fine(); break;
                case "look": marks = Elements().Select((item, i) => { item.n = i + 1; return item; }).ToList(); result = Result.Fine(); result.marks = marks; break;
                case "read": result = Result.Fine(); result.text = Read(); break;
                default: result = Result.Problem("unknown"); break;
            }
            // Numbers belong to what was on the screen when they were given.
            if (order.act != "look" && order.act != "read" && result.ok) marks = new List<Mark>();
            result.title = Title(GetForegroundWindow());
            return result;
        }

        static Result Address(string text)
        {
            if (!Uri.TryCreate(text, UriKind.Absolute, out var address) || (address.Scheme != "https" && address.Scheme != "http")) return Result.Problem("unknown");
            Process.Start(new ProcessStartInfo(address.AbsoluteUri) { UseShellExecute = true });
            return Result.Fine(address.Host.Replace("www.", ""));
        }

        static readonly Dictionary<string, string> Folders = new Dictionary<string, string>
        {
            ["downloads"] = "shell:Downloads", ["documents"] = "shell:Personal", ["desktop"] = "shell:Desktop", ["pictures"] = "shell:My Pictures", ["photos folder"] = "shell:My Pictures",
            ["music folder"] = "shell:My Music", ["videos"] = "shell:My Video", ["files"] = "shell:MyComputerFolder", ["my computer"] = "shell:MyComputerFolder", ["this pc"] = "shell:MyComputerFolder", ["file explorer"] = "shell:MyComputerFolder", ["recycle bin"] = "shell:RecycleBinFolder",
        };
        static Result OpenApp(Order order)
        {
            var wanted = Plain(order.text);
            var folder = Regex.Replace(wanted, "^(my |the )+| folder$", "");
            if (Folders.TryGetValue(folder, out var place) || Folders.TryGetValue(wanted, out place))
            {
                Process.Start("explorer.exe", place);
                return Result.Fine(folder);
            }
            // Everything in the Start menu, also what came from the Microsoft Store.
            dynamic shell = Activator.CreateInstance(System.Type.GetTypeFromProgID("Shell.Application"));
            string id = null, name = null;
            var best = 0;
            foreach (dynamic item in shell.NameSpace("shell:AppsFolder").Items())
            {
                string title = item.Name;
                var fit = Fit(title, wanted);
                if (fit < best || fit == 0 || (fit == best && title.Length >= name.Length)) continue;
                best = fit;
                name = title;
                id = item.Path;
            }
            if (id == null) return Result.Problem("notfound");
            if (!order.sure && (TerminalName.IsMatch(name) || Regex.IsMatch(name, "uninstall", RegexOptions.IgnoreCase))) return Result.Ask("command", name);
            Process.Start("explorer.exe", "\"shell:AppsFolder\\" + id + "\"");
            return Result.Fine(name);
        }

        Result Click(Order order, int times, bool right)
        {
            double x = order.x, y = order.y;
            string name = null;
            if (order.n > 0 || !string.IsNullOrEmpty(order.text))
            {
                Mark mark;
                if (order.n > 0)
                {
                    mark = marks.FirstOrDefault(item => item.n == order.n);
                    // The window may have changed since: only what still stands there is clicked.
                    if (mark != null) mark = Elements().FirstOrDefault(item => item.name == mark.name && Math.Abs(item.x - mark.x) < 0.01 && Math.Abs(item.y - mark.y) < 0.01);
                }
                else
                {
                    var wanted = Plain(order.text);
                    mark = Elements().Select(item => new { item, fit = Fit(item.name, wanted) }).Where(it => it.fit > 0).OrderByDescending(it => it.fit).ThenBy(it => it.item.name.Length).FirstOrDefault()?.item;
                }
                if (mark == null) return Result.Problem("notfound");
                name = mark.name;
                if (!order.sure && !right && Risky.IsMatch(name)) return Result.Ask("press", name);
                x = mark.x + mark.w / 2;
                y = mark.y + mark.h / 2;
            }
            else if (x < 0 || y < 0 || x > 1 || y > 1) return Result.Problem("unknown");
            var screen = Screen.PrimaryScreen.Bounds;
            SetCursorPos(screen.X + (int)(x * (screen.Width - 1)), screen.Y + (int)(y * (screen.Height - 1)));
            Thread.Sleep(60);
            for (var i = 0; i < times; i++)
                if (!Send(Mouse(right ? 0x0008u : 0x0002u, 0), Mouse(right ? 0x0010u : 0x0004u, 0))) return Result.Problem("blocked");
            return Result.Fine(name);
        }

        static Result Type(Order order)
        {
            if (string.IsNullOrEmpty(order.text)) return Result.Problem("unknown");
            var focused = Focused();
            if (!order.sure && focused != null && focused.Current.IsPassword) return Result.Ask("password", null);
            var inputs = new List<Input>();
            foreach (var letter in order.text.Replace("\r", ""))
            {
                // A line break inside the text could send a message or run a command, so it is only a line break when the owner said yes.
                if (letter == '\n' && !order.sure) { inputs.Add(Unicode(' ', false)); inputs.Add(Unicode(' ', true)); continue; }
                if (letter == '\n') { inputs.Add(Press(0x0D, false)); inputs.Add(Press(0x0D, true)); continue; }
                inputs.Add(Unicode(letter, false));
                inputs.Add(Unicode(letter, true));
            }
            for (var i = 0; i < inputs.Count; i += 40)
            {
                if (!Send(inputs.Skip(i).Take(40).ToArray())) return Result.Problem("blocked");
                Thread.Sleep(8);
            }
            return Result.Fine();
        }

        static readonly Dictionary<string, ushort> Keys = new Dictionary<string, ushort>
        {
            ["enter"] = 0x0D, ["escape"] = 0x1B, ["tab"] = 0x09, ["space"] = 0x20, ["backspace"] = 0x08, ["delete"] = 0x2E, ["up"] = 0x26, ["down"] = 0x28, ["left"] = 0x25, ["right"] = 0x27,
            ["home"] = 0x24, ["end"] = 0x23, ["pageup"] = 0x21, ["pagedown"] = 0x22, ["f5"] = 0x74, ["f11"] = 0x7A, ["louder"] = 0xAF, ["quieter"] = 0xAE, ["mute"] = 0xAD, ["play"] = 0xB3, ["next"] = 0xB0, ["previous"] = 0xB1,
            ["ctrl"] = 0x11, ["shift"] = 0x10, ["alt"] = 0x12, ["win"] = 0x5B,
        };
        static Result Key(Order order)
        {
            var parts = (order.key ?? "").ToLowerInvariant().Split('+');
            var codes = new List<ushort>();
            foreach (var part in parts)
            {
                if (Keys.TryGetValue(part, out var code)) codes.Add(code);
                else if (part.Length == 1 && (char.IsDigit(part[0]) || (part[0] >= 'a' && part[0] <= 'z'))) codes.Add(char.ToUpperInvariant(part[0]));
                else return Result.Problem("unknown");
            }
            // With the Windows key a command line is one step away. Only the desktop is shown with it.
            if (parts.Contains("win") && order.key != "win+d") return Result.Problem("unknown");
            if (!order.sure)
            {
                var program = Program(GetForegroundWindow());
                if (parts.Last() == "delete" && program.Equals("explorer", StringComparison.OrdinalIgnoreCase)) return Result.Ask("delete", null);
                if (parts.Last() == "enter" && !Writing.IsMatch(program))
                {
                    var focused = Focused();
                    var name = focused == null ? "" : focused.Current.Name + " " + focused.Current.AutomationId;
                    if (Terminal.IsMatch(program)) return Result.Ask("command", null);
                    if (!Searching.IsMatch(name)) return Result.Ask("enter", null);
                }
            }
            for (var i = 0; i < Math.Max(1, Math.Min(order.amount, 10)); i++)
                if (!Send(codes.Select(code => Press(code, false)).Concat(Enumerable.Reverse(codes).Select(code => Press(code, true))).ToArray())) return Result.Problem("blocked");
            return Result.Fine();
        }

        static Result Scroll(int amount)
        {
            GetWindowRect(GetForegroundWindow(), out var window);
            GetCursorPos(out var mouse);
            // The wheel turns whatever is under the mouse.
            if (mouse.X < window.Left || mouse.X > window.Right || mouse.Y < window.Top || mouse.Y > window.Bottom) SetCursorPos((window.Left + window.Right) / 2, (window.Top + window.Bottom) / 2);
            amount = Math.Max(-60, Math.Min(60, amount));
            for (var i = 0; i < Math.Abs(amount); i++)
            {
                if (!Send(Mouse(0x0800, amount > 0 ? -120 : 120))) return Result.Problem("blocked");
                Thread.Sleep(12);
            }
            return Result.Fine();
        }

        static Result Switch(string text)
        {
            var wanted = Plain(text);
            var found = IntPtr.Zero;
            string name = null;
            var best = 0;
            EnumWindows((window, _) =>
            {
                if (!IsWindowVisible(window)) return true;
                GetWindowThreadProcessId(window, out var process);
                var title = Title(window);
                if (title.Length == 0 || process == Process.GetCurrentProcess().Id) return true;
                var fit = Math.Max(Fit(title, wanted), Fit(Program(window), wanted));
                if (fit > best) { best = fit; found = window; name = title; }
                return true;
            }, IntPtr.Zero);
            if (found == IntPtr.Zero) return Result.Problem("notfound");
            if (IsIconic(found)) ShowWindow(found, 9);
            // Windows lets a program change the window in front only right after a key was pressed.
            Send(Press(0x12, false), Press(0x12, true));
            SetForegroundWindow(found);
            return Result.Fine(name);
        }

        // Eyes

        static readonly ControlType[] Useful = { ControlType.Button, ControlType.Hyperlink, ControlType.Edit, ControlType.MenuItem, ControlType.TabItem, ControlType.ListItem, ControlType.CheckBox, ControlType.RadioButton, ControlType.ComboBox, ControlType.TreeItem, ControlType.SplitButton, ControlType.DataItem };
        const int MostMarks = 150;

        /// <summary>What can be clicked in the window in front, by the names that Windows gives to screen readers.</summary>
        static List<Mark> Elements() => InTime(() =>
        {
            var found = new List<Mark>();
            var screen = Screen.PrimaryScreen.Bounds;
            var wanted = new AndCondition(
                new PropertyCondition(AutomationElement.IsOffscreenProperty, false), new PropertyCondition(AutomationElement.IsEnabledProperty, true),
                new OrCondition(Useful.Select(type => (Condition)new PropertyCondition(AutomationElement.ControlTypeProperty, type)).ToArray()));
            var ask = new CacheRequest { AutomationElementMode = AutomationElementMode.None };
            ask.Add(AutomationElement.NameProperty);
            ask.Add(AutomationElement.BoundingRectangleProperty);
            using (ask.Activate())
                foreach (AutomationElement item in AutomationElement.FromHandle(GetForegroundWindow()).FindAll(TreeScope.Descendants, wanted))
                {
                    var box = item.Cached.BoundingRectangle;
                    var name = (item.Cached.Name ?? "").Trim();
                    if (name.Length == 0 || box.IsEmpty || box.Width < 6 || box.Height < 6) continue;
                    var mark = new Mark { name = name.Length > 120 ? name.Substring(0, 120) : name, x = (box.X - screen.X) / screen.Width, y = (box.Y - screen.Y) / screen.Height, w = box.Width / screen.Width, h = box.Height / screen.Height };
                    if (mark.x + mark.w / 2 < 0 || mark.y + mark.h / 2 < 0 || mark.x + mark.w / 2 > 1 || mark.y + mark.h / 2 > 1) continue;
                    if (found.Any(other => other.name == mark.name && Math.Abs(other.x - mark.x) < 0.01 && Math.Abs(other.y - mark.y) < 0.01)) continue;
                    found.Add(mark);
                    if (found.Count == MostMarks) break;
                }
            return found;
        }) ?? new List<Mark>();

        static AutomationElement Focused() => InTime(() => AutomationElement.FocusedElement);

        /// <summary>The words in the window in front, without passwords.</summary>
        static string Read() => InTime(() =>
        {
            var window = AutomationElement.FromHandle(GetForegroundWindow());
            var words = new StringBuilder();
            foreach (AutomationElement item in window.FindAll(TreeScope.Descendants, new AndCondition(
                new PropertyCondition(AutomationElement.IsOffscreenProperty, false), new PropertyCondition(AutomationElement.IsPasswordProperty, false),
                new OrCondition(new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Text), new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Document), new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Hyperlink)))))
            {
                string text = null;
                if (item.Current.ControlType == ControlType.Document && item.TryGetCurrentPattern(TextPattern.Pattern, out var pattern))
                    text = string.Join(" ", ((TextPattern)pattern).GetVisibleRanges().Select(range => range.GetText(4000)));
                text = (text ?? item.Current.Name ?? "").Trim();
                if (text.Length > 1 && words.ToString().IndexOf(text, StringComparison.Ordinal) < 0) words.Append(text).Append('\n');
                if (words.Length > 4000) break;
            }
            return words.Length > 4000 ? words.ToString(0, 4000) : words.ToString();
        }) ?? "";

        /// <summary>Some programs answer very slowly, and she should not hang with them.</summary>
        static T InTime<T>(Func<T> what) where T : class
        {
            T result = null;
            var thread = new Thread(() => { try { result = what(); } catch (Exception) { } }) { IsBackground = true };
            thread.SetApartmentState(ApartmentState.MTA);
            thread.Start();
            thread.Join(7000);
            return result;
        }

        public byte[] Look(bool always)
        {
            var bounds = Screen.PrimaryScreen.Bounds;
            var scale = Math.Min(1.0, 1440.0 / bounds.Width);
            using (var whole = new Bitmap(bounds.Width, bounds.Height, PixelFormat.Format24bppRgb))
            using (var small = new Bitmap((int)(bounds.Width * scale), (int)(bounds.Height * scale), PixelFormat.Format24bppRgb))
            using (var memory = new MemoryStream())
            {
                using (var from = Graphics.FromImage(whole))
                {
                    from.CopyFromScreen(bounds.Location, Point.Empty, bounds.Size);
                    GetCursorPos(out var mouse);
                    // The picture has no mouse in it, so a ring shows where it is.
                    using (var pen = new Pen(Color.FromArgb(255, 196, 107), 3)) from.DrawEllipse(pen, mouse.X - bounds.X - 12, mouse.Y - bounds.Y - 12, 24, 24);
                }
                using (var to = Graphics.FromImage(small)) { to.InterpolationMode = InterpolationMode.Bilinear; to.DrawImage(whole, 0, 0, small.Width, small.Height); }
                var quality = new EncoderParameters(1) { Param = { [0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 55L) } };
                small.Save(memory, ImageCodecInfo.GetImageEncoders().First(codec => codec.MimeType == "image/jpeg"), quality);
                var picture = memory.ToArray();
                if (!always && last != null && picture.SequenceEqual(last)) return null;
                return last = picture;
            }
        }

        // Words

        static string Plain(string text) => Regex.Replace((text ?? "").ToLowerInvariant(), @"[^\p{L}\p{M}\p{N}]+", " ").Trim();
        static int Fit(string name, string wanted)
        {
            var plain = Plain(name);
            if (plain.Length == 0 || wanted.Length == 0) return 0;
            if (plain == wanted) return 4;
            if (plain.StartsWith(wanted + " ")) return 3;
            if ((" " + plain + " ").Contains(" " + wanted + " ")) return 2;
            return wanted.Split(' ').All(word => (" " + plain + " ").Contains(" " + word + " ")) ? 1 : 0;
        }
        static string Title(IntPtr window)
        {
            var text = new StringBuilder(300);
            GetWindowText(window, text, text.Capacity);
            return text.ToString();
        }
        static string Program(IntPtr window)
        {
            GetWindowThreadProcessId(window, out var id);
            try { return Process.GetProcessById(id).ProcessName; } catch (Exception) { return ""; }
        }

        // Windows itself

        static bool Send(params Input[] inputs) => SendInput((uint)inputs.Length, inputs, Marshal.SizeOf(typeof(Input))) == inputs.Length;
        static Input Mouse(uint flags, int wheel) => new Input { type = 0, data = new InputData { mouse = new MouseData { flags = flags, data = wheel } } };
        static Input Press(ushort key, bool up) => new Input { type = 1, data = new InputData { keyboard = new KeyData { key = key, flags = (up ? 2u : 0u) | (Extended(key) ? 1u : 0u) } } };
        static bool Extended(ushort key) => (key >= 0x21 && key <= 0x28) || key == 0x2E || key == 0x5B || key >= 0xAD;
        static Input Unicode(char letter, bool up) => new Input { type = 1, data = new InputData { keyboard = new KeyData { scan = letter, flags = 4u | (up ? 2u : 0u) } } };

        [StructLayout(LayoutKind.Sequential)] struct Input { public uint type; public InputData data; }
        [StructLayout(LayoutKind.Explicit)] struct InputData { [FieldOffset(0)] public MouseData mouse; [FieldOffset(0)] public KeyData keyboard; }
        [StructLayout(LayoutKind.Sequential)] struct MouseData { public int x, y, data; public uint flags, time; public IntPtr extra; }
        [StructLayout(LayoutKind.Sequential)] struct KeyData { public ushort key, scan; public uint flags, time; public IntPtr extra; }
        [StructLayout(LayoutKind.Sequential)] struct Box { public int Left, Top, Right, Bottom; }
        [StructLayout(LayoutKind.Sequential)] struct Spot { public int X, Y; }
        delegate bool EachWindow(IntPtr window, IntPtr extra);

        [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint count, Input[] inputs, int size);
        [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
        [DllImport("user32.dll")] static extern bool GetCursorPos(out Spot spot);
        [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr window);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int how);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr window);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Box box);
        [DllImport("user32.dll")] static extern bool EnumWindows(EachWindow each, IntPtr extra);
        [DllImport("user32.dll")] static extern int GetWindowThreadProcessId(IntPtr window, out int process);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int most);
    }
}
