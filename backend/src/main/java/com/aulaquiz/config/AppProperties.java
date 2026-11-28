package com.aulaquiz.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Configuración propia de AulaQuiz. Todos los valores sensibles llegan desde variables de entorno
 * (ver application.yml y README).
 */
@ConfigurationProperties(prefix = "aulaquiz")
public record AppProperties(
        Jwt jwt,
        Cors cors,
        Storage storage,
        Cloudinary cloudinary,
        Seed seed,
        Admin admin,
        EmbeddedDb embeddedDb
) {
    public record Jwt(String secret, long expirationMinutes) {
    }

    public record Cors(List<String> allowedOrigins) {
    }

    public record Storage(String provider, String localDir, String publicBaseUrl, long maxImageBytes) {
    }

    public record Cloudinary(String cloudName, String apiKey, String apiSecret, String folder) {
        public boolean isConfigured() {
            return notBlank(cloudName) && notBlank(apiKey) && notBlank(apiSecret);
        }
    }

    public record Seed(boolean demoData) {
    }

    public record Admin(String email, String password, String fullName) {
    }

    public record EmbeddedDb(int port, String dataDir) {
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }
}
