# syntax=docker/dockerfile:1
# 空投 App —— 独立镜像，不影响宿主机任何已有 Node 环境
FROM node:20-alpine

WORKDIR /app

# 只装生产依赖（bcryptjs），利用层缓存
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# 应用代码
COPY server.js ./
COPY lib ./lib
COPY public ./public
COPY preview ./preview

# 数据目录（挂卷进来，容器重建不丢数据）
RUN mkdir -p /app/data
VOLUME ["/app/data"]

ENV NODE_ENV=production
ENV PORT=5178
ENV HOST=0.0.0.0

EXPOSE 5178

# 用非 root 运行
USER node

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5178/api/bootstrap').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
