# Base dependencies stage
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Development stage (used by docker-compose.yml)
FROM deps AS development
COPY index.html tsconfig.json vite.config.ts vitest.config.ts eslint.config.js tailwind.config.js postcss.config.js ./
COPY src ./src
COPY public ./public
EXPOSE 3000
CMD ["npm", "run", "dev"]

# Production build stage
FROM deps AS builder
COPY index.html tsconfig.json vite.config.ts vitest.config.ts eslint.config.js tailwind.config.js postcss.config.js ./
COPY src ./src
COPY public ./public
RUN npm run build

# Production static server stage
FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
