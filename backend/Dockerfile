# 1. Build stage
FROM maven:3.9.6-eclipse-temurin-17-alpine AS build
WORKDIR /app

# Cache dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Build application jar
COPY src ./src
RUN mvn clean package -DskipTests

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
