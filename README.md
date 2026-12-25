# Прототип виджета Ванта

React + TypeScript + Vite, без бэкенда. Нужен Node.js 20 или новее.

    npm install
    npm run dev          # локальный сервер
    npm run build        # сборка для Vercel: dist
    npm run build:file   # один HTML-файл для отправки: dist-file/index.html

- `src/data.ts` – тексты, банки, МФО, цены, сценарии
- `src/screens.tsx` – экраны
- `src/ui.tsx` – общие компоненты
- `src/styles.css` – токены и стили из Figma
- `src/embed.ts` – параметры встраивания (`?embed=1`)
- `handoff/` – пример страницы с виджетом и инструкция для разработчиков
