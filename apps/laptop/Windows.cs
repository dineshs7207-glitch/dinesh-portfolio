using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace Ziva
{
    static class Look
    {
        public static readonly Color Ground = Color.FromArgb(4, 20, 26), Panel = Color.FromArgb(14, 34, 42), Ice = Color.FromArgb(143, 220, 245), Gold = Color.FromArgb(255, 196, 107), White = Color.FromArgb(234, 249, 255), Mute = Color.FromArgb(160, 190, 200);
        public static Font Letters(float size, bool bold = false) => new Font("Segoe UI", size, bold ? FontStyle.Bold : FontStyle.Regular);
        public static Button Button(string text, bool gold)
        {
            var button = new Button { Text = text, FlatStyle = FlatStyle.Flat, AutoSize = true, Padding = new Padding(12, 6, 12, 6), Font = Letters(11, gold), BackColor = gold ? Gold : Ground, ForeColor = gold ? Ground : White, Margin = new Padding(0, 6, 10, 6), Cursor = Cursors.Hand };
            button.FlatAppearance.BorderColor = gold ? Gold : Color.FromArgb(60, 110, 125);
            return button;
        }
        public static Label Words(string text, float size, Color color, bool bold = false) => new Label { Text = text, Font = Letters(size, bold), ForeColor = color, AutoSize = true, MaximumSize = new Size(440, 0), Margin = new Padding(0, 0, 0, 10), UseMnemonic = false };
    }

    /// <summary>The one window: connect this laptop, and let her in or not.</summary>
    class MainWindow : Form
    {
        const int StopKey = 1;
        readonly Link link;
        readonly FlowLayoutPanel page = new FlowLayoutPanel { Dock = DockStyle.Fill, FlowDirection = FlowDirection.TopDown, WrapContents = false, Padding = new Padding(28, 24, 28, 20), AutoScroll = true };
        Bar bar;

        public MainWindow(Link link)
        {
            this.link = link;
            Text = "Ziva on your laptop";
            BackColor = Look.Ground;
            ClientSize = new Size(500, 400);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (Exception) { }
            Controls.Add(page);
            link.Says += words => Later(() => bar?.Say(words));
            link.Ended += why => Later(() => { HideBar(); Draw(why); WindowState = FormWindowState.Normal; });
            Draw(null);
        }
        void Later(Action what) { if (IsHandleCreated && !IsDisposed) BeginInvoke(what); }

        void Draw(string note)
        {
            page.SuspendLayout();
            page.Controls.Clear();
            if (!link.Paired) DrawPairing(note);
            else if (link.On)
            {
                page.Controls.Add(Look.Words("Ziva is connected", 20, Look.White, true));
                page.Controls.Add(Look.Words("She can see this screen and use the mouse and the keyboard, for as long as you want. The bar at the top stays while she is here.", 11, Look.Mute));
                var stop = Look.Button("Stop her now (F8)", true);
                stop.Click += (_, __) => link.Stop(null);
                page.Controls.Add(stop);
            }
            else
            {
                page.Controls.Add(Look.Words("Ziva is not connected", 20, Look.White, true));
                page.Controls.Add(Look.Words(note ?? "She can't see or do anything here until you let her in.", 11, Look.Mute));
                var let = Look.Button("Let Ziva in", true);
                let.Click += (_, __) => { link.Start(); ShowBar(); Draw(null); WindowState = FormWindowState.Minimized; };
                page.Controls.Add(let);
                page.Controls.Add(Look.Words("To stop her, press F8 or the Stop button at the top of the screen. After an hour without an order she leaves by herself.", 11, Look.Mute));
                var forget = Look.Button("Forget this laptop", false);
                forget.Click += (_, __) => { link.Forget(); Draw(null); };
                page.Controls.Add(forget);
            }
            page.ResumeLayout();
        }

        void DrawPairing(string note)
        {
            page.Controls.Add(Look.Words("Connect this laptop", 20, Look.White, true));
            page.Controls.Add(Look.Words("Open Computers in your admin, press \u201cGive me a code\u201d, and type it here.", 11, Look.Mute));
            var code = new TextBox { Font = Look.Letters(18), Width = 260, CharacterCasing = CharacterCasing.Upper, MaxLength = 9, BackColor = Look.Panel, ForeColor = Look.White, BorderStyle = BorderStyle.FixedSingle, Margin = new Padding(0, 0, 0, 10), AccessibleName = "Code" };
            var connect = Look.Button("Connect", true);
            var said = Look.Words(note ?? "", 11, Look.Gold);
            connect.Click += (_, __) =>
            {
                connect.Enabled = false;
                said.Text = "One moment.";
                var typed = code.Text;
                ThreadPool.QueueUserWorkItem(___ =>
                {
                    string wrong = null;
                    try { link.Pair(typed, Environment.MachineName); } catch (Exception error) { wrong = link.Reason(error); }
                    Later(() => { if (wrong == null) Draw("This laptop is connected to your admin. Let her in when you want her."); else { said.Text = wrong; connect.Enabled = true; } });
                });
            };
            AcceptButton = connect;
            page.Controls.AddRange(new Control[] { code, connect, said });
        }

        void ShowBar()
        {
            bar = new Bar(() => link.Stop(null));
            bar.Show();
            if (!RegisterHotKey(Handle, StopKey, 0, 0x77)) bar.NoKey();
        }
        void HideBar()
        {
            UnregisterHotKey(Handle, StopKey);
            bar?.Close();
            bar = null;
        }
        protected override void WndProc(ref Message message)
        {
            if (message.Msg == 0x0312) link.Stop(null);
            base.WndProc(ref message);
        }
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            link.Stop(null);
            base.OnFormClosing(e);
        }
        [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr window, int id, uint with, uint key);
        [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr window, int id);
    }

    /// <summary>Stays on top of everything while she is connected, and never takes the keyboard away from the window in use.</summary>
    class Bar : Form
    {
        readonly Label words = new Label { Text = "Ziva is connected", Font = Look.Letters(10, true), ForeColor = Look.White, AutoSize = false, Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleLeft, Padding = new Padding(14, 0, 0, 0), AutoEllipsis = true, UseMnemonic = false };
        readonly Button end;
        public Bar(Action stop)
        {
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            TopMost = true;
            StartPosition = FormStartPosition.Manual;
            BackColor = Look.Panel;
            Text = "Ziva";
            var screen = Screen.PrimaryScreen.WorkingArea;
            Size = new Size(430, 38);
            Location = new Point(screen.X + (screen.Width - Width) / 2, screen.Y);
            end = new Button { Text = "Stop (F8)", Dock = DockStyle.Right, Width = 110, FlatStyle = FlatStyle.Flat, BackColor = Look.Gold, ForeColor = Look.Ground, Font = Look.Letters(10, true), Cursor = Cursors.Hand };
            end.FlatAppearance.BorderSize = 0;
            end.Click += (_, __) => stop();
            Controls.Add(words);
            Controls.Add(end);
        }
        public void Say(string text) => words.Text = text;
        /// <summary>Another program has F8 already, so only the button stops her.</summary>
        public void NoKey() => end.Text = "Stop";
        protected override bool ShowWithoutActivation => true;
        protected override CreateParams CreateParams
        {
            get
            {
                var how = base.CreateParams;
                how.ExStyle |= 0x08000000 | 0x00000080; // never the active window, and not in Alt+Tab
                return how;
            }
        }
    }

    static class Start
    {
        [STAThread]
        static void Main(string[] args)
        {
            using (new Mutex(true, "ZivaOnYourLaptop", out var first))
            {
                if (!first) return;
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                // Another address is only for trying it out during development.
                var home = args.Length == 1 && args[0].StartsWith("http://localhost:") ? args[0] : "https://dineshrevanths.tech";
                var folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Ziva");
                Application.Run(new MainWindow(new Link(home, folder, new Hands())));
            }
        }
    }
}
