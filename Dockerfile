# One file, two images: docker build --target api|web
FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/profile/package.json packages/profile/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci
COPY . .
ENV STANDALONE=1
RUN npm run build

FROM node:22-alpine AS api-deps
WORKDIR /repo
COPY package.json package-lock.json ./
COPY packages/profile/package.json packages/profile/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev -w @portfolio/api -w @portfolio/profile

FROM node:22-alpine AS api
ENV NODE_ENV=production
WORKDIR /repo
COPY --from=api-deps /repo ./
COPY --from=build /repo/packages/profile/dist packages/profile/dist
COPY --from=build /repo/apps/api/dist apps/api/dist
COPY apps/api/migrations apps/api/migrations
USER node
EXPOSE 4000
CMD ["node", "apps/api/dist/main.js"]

FROM node:22-alpine AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0
WORKDIR /repo
COPY --from=build --chown=node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node /repo/apps/web/.next/static apps/web/.next/static
COPY --from=build --chown=node /repo/apps/web/public apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
