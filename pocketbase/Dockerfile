FROM alpine:3.21 AS download
ARG PB_VERSION=0.40.6
ARG TARGETARCH=amd64
RUN apk add --no-cache curl unzip ca-certificates \
 && curl -fSL --retry 3 "https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_${TARGETARCH}.zip" -o /tmp/pb.zip \
 && unzip -o /tmp/pb.zip -d /tmp/pb \
 && chmod +x /tmp/pb/pocketbase

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata \
 && addgroup -S pocketbase && adduser -S -G pocketbase pocketbase
COPY --from=download /tmp/pb/pocketbase /usr/local/bin/pocketbase
RUN mkdir -p /pb/pb_data /pb/pb_migrations /pb/pb_hooks && chown -R pocketbase:pocketbase /pb
WORKDIR /pb
USER pocketbase
EXPOSE 8090
VOLUME ["/pb/pb_data"]
CMD ["pocketbase", "serve", "--http=0.0.0.0:8090", "--dir=/pb/pb_data", "--migrationsDir=/pb/pb_migrations", "--hooksDir=/pb/pb_hooks", "--encryptionEnv=POCKETBASE_ENCRYPTION_KEY"]
