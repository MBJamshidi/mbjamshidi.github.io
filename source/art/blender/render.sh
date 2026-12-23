#!/bin/sh
# Renders every scene in both themes into art/blender/out, then exports the WebP files.
# Needs: pip install bpy scikit-image pillow numpy. Takes a few hours on a CPU.
cd "$(dirname "$0")" || exit 1
mkdir -p out
for t in dark light; do
  python run.py hero3 $t 1800 1170 160 "$PWD/out/hero-$t.png"
  for n in heart brain tumour grid offshore cell arm humanoid microrobot reactor motor coax bridge; do
    case "$n" in heart|brain|tumour) samples=112;; microrobot|cell|grid) samples=80;; *) samples=64;; esac
    python run.py $n $t 1280 1040 $samples "$PWD/out/$n-$t.png"
  done
  for n in pai pinn hinn iot iiot iobnt network; do
    python method_diagrams.py $n $t "$PWD/out/method-$n-$t.png"
  done
done
cd ../.. && python art/export.py art/blender/out
