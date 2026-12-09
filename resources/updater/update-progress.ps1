param(
    [string]$AppProcessName = "GameVault",
    [int]$OldProcessId = 0,
    [int]$TimeoutSeconds = 600
)

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$form = New-Object System.Windows.Forms.Form
$form.Text = "GameVault 更新"
$form.ClientSize = New-Object System.Drawing.Size(400, 132)
$form.StartPosition = "CenterScreen"
$form.FormBorderStyle = "FixedDialog"
$form.MaximizeBox = $false
$form.MinimizeBox = $false
$form.ControlBox = $false
$form.TopMost = $true
$form.BackColor = [System.Drawing.ColorTranslator]::FromHtml("#17130e")
$form.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#eee5d8")

$title = New-Object System.Windows.Forms.Label
$title.Text = "正在安装更新"
$title.Font = New-Object System.Drawing.Font("Microsoft YaHei UI", 12, [System.Drawing.FontStyle]::Bold)
$title.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#f0dfc2")
$title.AutoSize = $false
$title.Size = New-Object System.Drawing.Size(360, 30)
$title.Location = New-Object System.Drawing.Point(20, 22)
$form.Controls.Add($title)

$message = New-Object System.Windows.Forms.Label
$message.Text = "GameVault 正在更新，完成后会自动重新打开。"
$message.Font = New-Object System.Drawing.Font("Microsoft YaHei UI", 9)
$message.ForeColor = [System.Drawing.ColorTranslator]::FromHtml("#a99b87")
$message.AutoSize = $false
$message.Size = New-Object System.Drawing.Size(360, 24)
$message.Location = New-Object System.Drawing.Point(20, 56)
$form.Controls.Add($message)

$bar = New-Object System.Windows.Forms.ProgressBar
$bar.Style = "Marquee"
$bar.MarqueeAnimationSpeed = 24
$bar.Size = New-Object System.Drawing.Size(360, 6)
$bar.Location = New-Object System.Drawing.Point(20, 94)
$form.Controls.Add($bar)

$started = Get-Date
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 700
$timer.Add_Tick({
    if (((Get-Date) - $started).TotalSeconds -gt $TimeoutSeconds) {
        $form.Close()
        return
    }
    try {
        $newApp = Get-Process -Name $AppProcessName -ErrorAction SilentlyContinue |
            Where-Object { $_.Id -ne $OldProcessId -and $_.MainWindowHandle -ne [IntPtr]::Zero } |
            Select-Object -First 1
        if ($newApp) {
            $form.Close()
        }
    } catch {
        # Keep the progress window alive; the next tick retries.
    }
})
$timer.Start()
$form.Add_FormClosed({ $timer.Stop() })
[void]$form.ShowDialog()
