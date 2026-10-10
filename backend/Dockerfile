# 1. Build stage
FROM maven:3.9.6-eclipse-temurin-17-alpine AS build
WORKDIR /app

# Configure Google Maven Mirror and retry settings to prevent HTTP 429 Too Many Requests on Render
COPY settings.xml /root/.m2/settings.xml

# Cache dependencies
COPY pom.xml .
COPY settings.xml .
RUN mvn dependency:go-offline -B -s settings.xml \
    -Dmaven.wagon.http.retryHandler.count=5 \
    -Dmaven.wagon.http.retryHandler.requestSentEnabled=true \
    -Dmaven.wagon.http.serviceUnavailableRetryHandler.count=5 || true

# Build application jar
COPY src ./src
RUN mvn package -DskipTests -B -s settings.xml \
    -Dmaven.wagon.http.retryHandler.count=5 \
    -Dmaven.wagon.http.retryHandler.requestSentEnabled=true \
    -Dmaven.wagon.http.serviceUnavailableRetryHandler.count=5

# 2. Runtime stage
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

# Create storage directory
RUN mkdir -p /app/storage

# Copy built artifact
COPY --from=build /app/target/etm-backend-0.0.1-SNAPSHOT.jar app.jar

ENV PORT=8080
EXPOSE 8080

# Restrict heap to 380MB to ensure stable operation within 512MB RAM of Render Free Tier
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-Xmx380m", "-Xss512k", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
