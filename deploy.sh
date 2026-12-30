#!/bin/bash
read -p "GitHub username: " U; read -p "Repository name (e.g. bcs-practice): " R
echo "আগে github.com এ '$R' নামে একটি খালি PUBLIC repository বানান (README tick দেবেন না), তারপর Enter চাপুন।"; read
[ -d .git ] || git init
git add . && git commit -m "BCS practice site"; git branch -M main
git remote remove origin 2>/dev/null; git remote add origin https://github.com/$U/$R.git
git push -u origin main
echo "এবার https://github.com/$U/$R/settings/pages → Deploy from a branch → main → /(root) → Save"
echo "১–২ মিনিট পরে: https://$U.github.io/$R/"
