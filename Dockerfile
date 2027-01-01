# The built app as files. The container puts them into the folder that the Nginx of the server
# serves, and ends: see docker/README.md.

# The result does not depend on the platform, so build it on the one of this machine.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# Without the scripts: "prepare" sets up the git hooks.
RUN npm ci --ignore-scripts
COPY . .
# Public: both are shown on the privacy page.
ARG VITE_OPERATOR_NAME
ARG VITE_OPERATOR_EMAIL
RUN npm run build

FROM busybox:stable
COPY --from=build /app/dist /app
COPY docker/publish.sh /publish.sh
CMD ["sh", "/publish.sh"]
