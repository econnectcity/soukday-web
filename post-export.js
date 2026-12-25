const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'out');
const oldDir = path.join(outDir, '_next');
const newDir = path.join(outDir, 'next-assets');

const fse = require('fs-extra');

// 1. Rename physical folder
if (fse.existsSync(oldDir)) {
  try {
    fse.moveSync(oldDir, newDir, { overwrite: true });
    console.log('Successfully moved _next folder to next-assets');
  } catch (err) {
    console.warn('moveSync retry fallback:', err.message);
    fse.copySync(oldDir, newDir, { overwrite: true });
    try {
      fse.removeSync(oldDir);
    } catch (e) {
      // On Windows file locks, silently ignore
    }
    console.log('Copied and removed _next folder to next-assets');
  }
}

// 2. Safe URL replacement (avoids breaking JS variables like self.__next_f)
function safeReplace(content) {
  return content
    .replace(/\/_next\//g, '/next-assets/')
    .replace(/\\\/_next\\\//g, '\\/next-assets\\/')
    .replace(/"_next\//g, '"next-assets/')
    .replace(/'_next\//g, "'next-assets/")
    .replace(/_next\/static/g, 'next-assets/static');
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      walk(full);
    } else if (/\.(html|js|css|json|txt|xml)$/.test(f)) {
      const orig = fs.readFileSync(full, 'utf8');
      const replaced = safeReplace(orig);
      if (replaced !== orig) {
        fs.writeFileSync(full, replaced, 'utf8');
      }
    }
  }
}

walk(outDir);

// 3. Write LiteSpeed / Apache .htaccess
const htaccessContent = `<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Force HTTPS
  RewriteCond %{HTTPS} !=on
  RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # Same-origin API gateway
  RewriteRule ^_s/(.*)$ /gw.php?p=$1 [QSA,L]

  # Never rewrite static assets
  RewriteRule ^next-assets/ - [L]
  RewriteRule ^favicon\\.ico - [L]
  RewriteRule ^robots\\.txt - [L]
  RewriteRule ^sitemap\\.xml - [L]

  # 301 redirect legacy English public URLs to canonical French URLs (before -d check)
  RewriteRule ^product/([^/]+)/?$ /produit/$1/ [R=301,L]
  RewriteRule ^product/?$ /produits/ [R=301,L]
  RewriteRule ^products/?$ /produits/ [R=301,L]
  RewriteRule ^store/(.+?)/?$ /boutique/$1/ [R=301,L]
  RewriteRule ^store/?$ /boutiques/ [R=301,L]
  RewriteRule ^seller/(.+?)/?$ /boutique/$1/ [R=301,L]
  RewriteRule ^seller/?$ /boutiques/ [R=301,L]
  RewriteRule ^sellers/?$ /boutiques/ [R=301,L]
  RewriteRule ^categories/(.+?)/?$ /categorie/$1/ [R=301,L]
  RewriteRule ^categories/?$ /categorie/all/ [R=301,L]
  RewriteRule ^category/(.+?)/?$ /categorie/$1/ [R=301,L]
  RewriteRule ^category/?$ /categorie/all/ [R=301,L]
  RewriteRule ^produit/?$ /produits/ [R=301,L]
  RewriteRule ^boutique/?$ /boutiques/ [R=301,L]
  RewriteRule ^categorie/?$ /categorie/all/ [R=301,L]
  RewriteRule ^blog/?$ /blogs/ [R=301,L]

  # Serve existing file or directory directly
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  # Enforce trailing slash on canonical French dynamic routes
  RewriteCond %{REQUEST_URI} !/$
  RewriteRule ^produit/([^/]+)$ /produit/$1/ [R=301,L]
  RewriteCond %{REQUEST_URI} !/$
  RewriteRule ^boutique/(.+)$ /boutique/$1/ [R=301,L]
  RewriteCond %{REQUEST_URI} !/$
  RewriteRule ^categorie/(.+)$ /categorie/$1/ [R=301,L]

  # Handle Next.js dynamic routes (trailingSlash: true exports */index.html)
  RewriteRule ^produit/([^/]+)/$ /produit/[slug]/index.html [L]
  RewriteRule ^produit/?$ /produits/index.html [L]
  RewriteRule ^boutique/(.+)/$ /boutique/[...slug]/index.html [L]
  RewriteRule ^boutique/?$ /boutiques/index.html [L]
  RewriteRule ^categorie/(.+)/$ /categorie/[...slug]/index.html [L]
  RewriteRule ^categorie/?$ /categorie/[...slug]/index.html [L]
  RewriteRule ^blog/([^/]+)/?$ /blog/[slug]/index.html [L]
  RewriteRule ^order-detail/([^/]+)/?$ /order-detail/[orderid]/index.html [L]
  RewriteRule ^order-detail/?$ /order-detail/index.html [L]
  RewriteRule ^profile/orderhistory/([^/]+)/?$ /profile/orderhistory/[orderid]/index.html [L]
  RewriteRule ^profile/orderhistory/?$ /profile/orderhistory/index.html [L]

  # Route matching directory index.html or .html static pages if they exist
  RewriteCond %{DOCUMENT_ROOT}/$1/index.html -f
  RewriteRule ^(.*)$ /$1/index.html [L]
  RewriteCond %{DOCUMENT_ROOT}/$1.html -f
  RewriteRule ^(.*)$ /$1.html [L]

  # Route all other requests to index.html for client-side routing
  RewriteRule ^ index.html [L]
</IfModule>

# MIME Types
<IfModule mod_mime.c>
  AddType text/css .css
  AddType application/javascript .js
  AddType image/svg+xml .svg
</IfModule>

# Compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json image/svg+xml
</IfModule>

# Caching: HTML fresh, static assets cached
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresDefault "access plus 1 month"
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType application/json "access plus 0 seconds"
</IfModule>

<IfModule mod_headers.c>
  Header always set X-Content-Type-Options "nosniff"
  Header always set X-Frame-Options "SAMEORIGIN"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=()"
  <FilesMatch "\.(html|htm)$">
    Header set Cache-Control "no-cache, no-store, must-revalidate"
    Header set Pragma "no-cache"
    Header set Expires "0"
  </FilesMatch>
</IfModule>
`;

const gatewaySrc = path.join(__dirname, 'scripts', 'gateway.php');
if (fs.existsSync(gatewaySrc)) {
  fs.copyFileSync(gatewaySrc, path.join(outDir, 'gw.php'));
  console.log('Copied scripts/gateway.php -> out/gw.php');
}

fs.writeFileSync(path.join(outDir, '.htaccess'), htaccessContent, 'utf8');
console.log('Static export post-processing complete and .htaccess created!');
