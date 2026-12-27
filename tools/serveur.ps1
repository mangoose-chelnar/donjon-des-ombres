# Petit serveur local pour jouer depuis le dossier du jeu, sans rien installer (Windows).
# Lancé par jouer.bat. Sert les fichiers du jeu sur http://localhost:8000 et ouvre le navigateur.
$port = 8000
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
try { $listener.Start() } catch { Write-Host "Impossible d'ouvrir le port $port : il est peut-etre deja utilise. Fermez l'autre fenetre du jeu et relancez."; Read-Host 'Entree pour fermer'; exit 1 }
Write-Host "Donjon des Ombres : http://localhost:$port  (laissez cette fenetre ouverte ; fermez-la pour arreter)"
Start-Process "http://localhost:$port/index.html"
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'; '.jpg' = 'image/jpeg'; '.png' = 'image/png'; '.glb' = 'model/gltf-binary' }
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ($path -eq '') { $path = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root $path))
    if ($file.StartsWith($root) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      if (-not $type) { $type = 'application/octet-stream' }
      $ctx.Response.ContentType = $type
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
  } catch { $ctx.Response.StatusCode = 500 }
  $ctx.Response.Close()
}
