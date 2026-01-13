# PowerShell script to generate PNG icons for the Chrome extension
# Run this script from the extension root folder

Add-Type -AssemblyName System.Drawing

$sizes = @(16, 32, 48, 128)
$outputDir = Join-Path $PSScriptRoot "..\icons"

# Ensure output directory exists
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir | Out-Null
}

foreach ($size in $sizes) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)
    
    # Green circle background
    $greenBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 16, 185, 129))
    $g.FillEllipse($greenBrush, 1, 1, $size - 2, $size - 2)
    
    # White dollar sign lines
    $penWidth = [Math]::Max(1.5, $size / 10)
    $whitePen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, $penWidth)
    $whitePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whitePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    
    # Vertical line
    $g.DrawLine($whitePen, $size / 2, $size * 0.25, $size / 2, $size * 0.75)
    
    # Top horizontal
    $g.DrawLine($whitePen, $size * 0.30, $size * 0.40, $size * 0.70, $size * 0.40)
    
    # Bottom horizontal
    $g.DrawLine($whitePen, $size * 0.30, $size * 0.60, $size * 0.70, $size * 0.60)
    
    # Save
    $outputPath = Join-Path $outputDir "icon$size.png"
    $bmp.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    
    # Cleanup
    $whitePen.Dispose()
    $greenBrush.Dispose()
    $g.Dispose()
    $bmp.Dispose()
    
    Write-Host "Created icon$size.png"
}

Write-Host "`nAll icons generated successfully in $outputDir"
