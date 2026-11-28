# ---------- Etapa 1: compilación ----------
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -B -q dependency:go-offline
COPY src ./src
RUN mvn -B -q -DskipTests package

# ---------- Etapa 2: ejecución ----------
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --create-home aulaquiz
COPY --from=build /app/target/aulaquiz-backend.jar app.jar
RUN mkdir -p /app/uploads && chown -R aulaquiz /app
USER aulaquiz
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"
EXPOSE 8080
# La plataforma de hosting define PORT; Spring Boot lo usa automáticamente.
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
