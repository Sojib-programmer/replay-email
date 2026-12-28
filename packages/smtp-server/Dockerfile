FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json README.md ./
COPY src ./src
USER node
EXPOSE 587 465
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "const net=require('net');const s=net.connect(Number(process.env.SMTP_PORT||587),'127.0.0.1',()=>{s.end();process.exit(0)});s.on('error',()=>process.exit(1));setTimeout(()=>process.exit(1),4000)"
CMD ["node", "src/server.mjs"]
