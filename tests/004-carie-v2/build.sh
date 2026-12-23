#!/bin/sh
# Compile le moteur (g++ seul, aucune bibliothèque) : ./build.sh <sortie>
g++ -std=c++17 -O3 -march=x86-64-v3 -ffast-math -fno-finite-math-only -pthread -o "${1:-carie}" main.cpp
