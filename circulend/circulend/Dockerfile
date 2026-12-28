# Build stage: compile the Spring Boot jar
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app

COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
# application.properties is git-ignored; the template reads every secret from environment variables.
RUN cp src/main/resources/application-template.properties src/main/resources/application.properties \
    && mvn -B -DskipTests package

# Run stage: small image with only the JRE
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/circulend-0.0.1-SNAPSHOT.jar app.jar

# Render provides the port through the PORT environment variable (default 10000).
EXPOSE 10000
ENTRYPOINT ["java", "-jar", "app.jar"]
