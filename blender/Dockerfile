# Headless Blender 4.x+ + glTF Optimization Image for run.cloud
#
# Build & push:
#   docker build -t ghcr.io/<org>/jxia-blender:4.2 -f blender/Dockerfile blender/
#   docker push ghcr.io/<org>/jxia-blender:4.2
#
# Register on run.cloud:
#   runcloud image create --ref ghcr.io/<org>/jxia-blender:4.2

FROM ubuntu:24.04

ARG DEBIAN_FRONTEND=noninteractive
ARG BLENDER_VERSION=4.2.3
ARG BLENDER_SERIES=4.2
ARG NODE_MAJOR=22

# Headless rendering, GL, OpenAL, font, and archive dependencies required by Blender
RUN apt-get update && apt-get install -y --no-install-recommends \
    bash \
    ca-certificates \
    curl \
    libegl1 \
    libfreetype6 \
    libgl1 \
    libglu1-mesa \
    libice6 \
    libsm6 \
    libx11-6 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxkbcommon0 \
    libxrender1 \
    libxxf86vm1 \
    python3 \
    xz-utils \
  && rm -rf /var/lib/apt/lists/*

# Install Blender 4.x headless binary
RUN curl -fsSL "https://download.blender.org/release/Blender${BLENDER_SERIES}/blender-${BLENDER_VERSION}-linux-x64.tar.xz" \
      -o /tmp/blender.tar.xz \
  && mkdir -p /opt/blender \
  && tar -xJf /tmp/blender.tar.xz -C /opt/blender --strip-components=1 \
  && ln -s /opt/blender/blender /usr/local/bin/blender \
  && rm -f /tmp/blender.tar.xz \
  && blender --version

# Install Node.js 22 and @gltf-transform/cli (includes Meshopt + WebP codecs)
# Optional KTX2 note: To enable native KTX2 encoding (`toktx`) in optimize_glb.sh,
# install Khronos KTX-Software release binaries (e.g. KTX-Software-*.deb) into /usr/local.
# Without `toktx`, optimize_glb.sh automatically falls back to Meshopt + WebP.
RUN curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash - \
  && apt-get install -y --no-install-recommends nodejs \
  && npm install -g @gltf-transform/cli \
  && rm -rf /var/lib/apt/lists/* \
  && node --version \
  && gltf-transform --version

WORKDIR /workspace
CMD ["bash"]
