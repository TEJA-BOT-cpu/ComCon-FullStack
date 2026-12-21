FROM maven:3-eclipse-temurin-21-noble AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN mvn -B -ntp -DskipTests package && cp target/comcon-backend-*.jar /build/comcon.jar

FROM eclipse-temurin:21-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 comcon \
    && useradd --system --uid 10001 --gid 10001 --home-dir /app --no-create-home comcon
WORKDIR /app
COPY --from=build --chown=10001:10001 /build/comcon.jar /app/comcon.jar
USER 10001:10001
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "/app/comcon.jar"]
