FROM node:20-alpine

WORKDIR /app

# Bağımlılıkları önce kopyala (cache katmanı)
COPY package.json package-lock.json* ./

# node_modules kur
RUN npm install --legacy-peer-deps

# Uygulama kodu (node_modules hariç .dockerignore ile)
COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
