$ErrorActionPreference = "Stop"

$productFolder = Join-Path $PSScriptRoot "images\product"
$manifestPath = Join-Path $PSScriptRoot "product-manifest.json"
$catalogPath = Join-Path $PSScriptRoot "products.json"

$extensions = @(".jpg", ".jpeg", ".png", ".gif", ".webp", ".jfif", ".bmp", ".svg", ".avif")

$files = Get-ChildItem -LiteralPath $productFolder -File |
    Where-Object { $extensions -contains $_.Extension.ToLowerInvariant() } |
    Sort-Object Name |
    ForEach-Object {
        [PSCustomObject]@{
            filename = $_.Name
            image = "assets/images/product/$($_.Name)"
        }
    }

$files | ConvertTo-Json -Depth 3 | Set-Content -LiteralPath $manifestPath -Encoding UTF8

$existingCatalog = @()
if (Test-Path $catalogPath) {
    $parsedCatalog = Get-Content -LiteralPath $catalogPath -Raw | ConvertFrom-Json
    if ($parsedCatalog -is [array]) {
        $existingCatalog = @($parsedCatalog)
    } elseif ($null -ne $parsedCatalog) {
        $existingCatalog = @($parsedCatalog)
    }
}

$existingByImage = @{}
foreach ($product in $existingCatalog) {
    if ($null -ne $product.image) {
        $existingByImage[[string]$product.image] = $product
    }
}

$nextId = 1
foreach ($product in $existingCatalog) {
    if ($null -ne $product.id -and [int]$product.id -ge $nextId) {
        $nextId = [int]$product.id + 1
    }
}

$manifestImages = @{}
$catalog = New-Object System.Collections.Generic.List[object]

# Keep manually edited products whose photos are stored outside this folder.
foreach ($product in $existingCatalog) {
    $image = [string]$product.image
    if (-not $image.StartsWith("assets/images/product/")) {
        $catalog.Add($product)
    }
}

foreach ($file in $files) {
    $manifestImages[$file.image] = $true
    if ($existingByImage.ContainsKey($file.image)) {
        $catalog.Add($existingByImage[$file.image])
        continue
    }

    $lower = $file.filename.ToLowerInvariant()
    $category = "Gadgets"
    if ($lower -match "speaker|airpods|headphone|audio|bass|bts|boom|studio") { $category = "Audio" }
    elseif ($lower -match "charger|cable|power|c to iphone|usb|cbl") { $category = "Power" }
    elseif ($lower -match "phone|nokia|samsung|iphone|screen|lens|memory|card|sim") { $category = "Phones" }

    $name = [System.IO.Path]::GetFileNameWithoutExtension($file.filename)
    $name = $name -replace "[_-]+", " " -replace "\s+", " "
    $name = $name.Trim()
    if ($name -match "(?i)^chatgpt image") { $name = "Featured accessory" }
    if (-not $name) { $name = "Product $nextId" }
    $name = (Get-Culture).TextInfo.ToTitleCase($name.ToLowerInvariant())

    $catalog.Add([PSCustomObject]@{
        id = $nextId
        name = $name
        category = $category
        price = $null
        old = 0
        tag = ""
        image = $file.image
    })
    $nextId++
}

$catalog | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $catalogPath -Encoding UTF8
Write-Host "Updated manifest with $($files.Count) photos and catalog with $($catalog.Count) products."
