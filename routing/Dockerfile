FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl osmium-tool unzip \
    && rm -rf /var/lib/apt/lists/*
COPY download.sh /usr/local/bin/download-star
RUN sed -i 's/\r$//' /usr/local/bin/download-star && chmod +x /usr/local/bin/download-star
ENTRYPOINT ["/usr/local/bin/download-star"]
