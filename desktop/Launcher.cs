// Light Windows build: one .exe with the game inside, opened in its own window by the system Microsoft Edge.
// No server, no install. Files and progress live in %LOCALAPPDATA%\AntediluvianTales (old name kept so saves survive).
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Carmesim")]
[assembly: AssemblyProduct("Carmesim")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Launcher {
    static string Edge() {
        foreach (var root in new[] { Registry.CurrentUser, Registry.LocalMachine })
            using (var k = root.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe")) {
                var p = k == null ? null : k.GetValue(null) as string; if (p != null && File.Exists(p)) return p;
            }
        foreach (var v in new[] { "ProgramFiles(x86)", "ProgramFiles" }) { var p = Path.Combine(Environment.GetEnvironmentVariable(v) ?? "", @"Microsoft\Edge\Application\msedge.exe"); if (File.Exists(p)) return p; }
        return null;
    }
    [STAThread]
    static int Main(string[] args) {
        try {
            var home = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AntediluvianTales"); var app = Path.Combine(home, "app");
            using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("game.zip"))
            using (var z = new ZipArchive(s))
                foreach (var f in z.Entries) {
                    var to = Path.GetFullPath(Path.Combine(app, f.FullName)); if (!to.StartsWith(app + Path.DirectorySeparatorChar) || f.Name == "") continue;
                    var i = new FileInfo(to); if (i.Exists && i.Length == f.Length && i.LastWriteTime == f.LastWriteTime.DateTime) continue;
                    Directory.CreateDirectory(Path.GetDirectoryName(to)); f.ExtractToFile(to, true);
                }
            var edge = Edge(); if (edge == null) { MessageBox.Show("Microsoft Edge was not found. Please use the full installer.", "Carmesim"); return 1; }
            var url = new Uri(Path.Combine(app, "index.html")).AbsoluteUri;
            Process.Start(new ProcessStartInfo(edge, "--app=\"" + url + "\" --user-data-dir=\"" + Path.Combine(home, "perfil") + "\" --window-size=1440,900 --no-first-run --no-default-browser-check --disable-sync --autoplay-policy=no-user-gesture-required --disable-features=msImplicitSignin,msEdgeSidebarV2 " + string.Join(" ", args)) { UseShellExecute = false });
            return 0;
        } catch (Exception e) { MessageBox.Show(e.Message, "Carmesim"); return 1; }
    }
}
