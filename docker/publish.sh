#!/bin/sh
# Copies the app into /web, a folder of the server, while the site is open.
set -eu

# The page last and at once: it must not name files that are not there yet.
cp /app/index.html /web/index.html.new
for item in /app/*; do
  [ "$item" = /app/index.html ] || cp -R "$item" /web/
done
mv /web/index.html.new /web/index.html
# The files of earlier versions stay: pages that are open load parts of them later.
echo 'Published.'
