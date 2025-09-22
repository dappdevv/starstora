#!/bin/bash

# Скрипт для сборки проекта

echo "Building TAC IPFS MVP..."

# Создание директорий данных если они не существуют
mkdir -p supabase-data
mkdir -p cluster-data
mkdir -p cluster-config
mkdir -p kong-config

echo "Installing API dependencies..."
cd api
npm install
cd ..

echo "Installing UI dependencies..."
cd ui
npm install
cd ..

echo "Building API..."
cd api
npm run build
cd ..

echo "Building UI..."
cd ui
npm run build
cd ..

echo "Build completed!"