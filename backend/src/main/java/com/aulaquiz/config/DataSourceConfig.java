package com.aulaquiz.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

/**
 * Configura la conexión a PostgreSQL.
 * <ul>
 *   <li>Si se define {@code DB_URL} se usa ese servidor (producción o PostgreSQL local propio).
 *       Acepta formato JDBC ({@code jdbc:postgresql://...}) o el formato de los proveedores en la nube
 *       ({@code postgres://usuario:clave@host:5432/base}).</li>
 *   <li>Si no se define, se inicia automáticamente un PostgreSQL embebido (binarios reales de PostgreSQL)
 *       con datos persistentes en la carpeta del usuario. Así el proyecto funciona en cualquier equipo
 *       con solo Java y Node instalados.</li>
 * </ul>
 */
@Configuration
public class DataSourceConfig {

    private static final Logger log = LoggerFactory.getLogger(DataSourceConfig.class);
    private static final String EMBEDDED_DB_NAME = "aulaquiz";

    @Bean(destroyMethod = "close")
    public HikariDataSource dataSource(@Value("${spring.datasource.url:}") String url,
                                       @Value("${spring.datasource.username:}") String username,
                                       @Value("${spring.datasource.password:}") String password,
                                       @Value("${aulaquiz.db.pool-size:5}") int poolSize,
                                       AppProperties props) throws IOException, SQLException {
        HikariConfig config = new HikariConfig();
        config.setPoolName("aulaquiz-pool");
        config.setMaximumPoolSize(poolSize);

        if (url == null || url.isBlank()) {
            EmbeddedPostgres pg = startEmbedded(props.embeddedDb());
            EmbeddedHolder.instance = pg;
            config.setJdbcUrl(pg.getJdbcUrl("postgres", EMBEDDED_DB_NAME));
            config.setUsername("postgres");
            config.setPassword("");
        } else {
            JdbcTarget target = normalize(url.trim(), username, password);
            config.setJdbcUrl(target.jdbcUrl());
            config.setUsername(target.username());
            config.setPassword(target.password());
            log.info("Conectando a PostgreSQL externo: {}", target.jdbcUrl().replaceAll("\\?.*$", ""));
        }
        return new HikariDataSource(config) {
            @Override
            public void close() {
                super.close();
                EmbeddedHolder.stop();
            }
        };
    }

    private EmbeddedPostgres startEmbedded(AppProperties.EmbeddedDb settings) throws IOException, SQLException {
        Path dataDir = Path.of(settings.dataDir()).toAbsolutePath();
        Files.createDirectories(dataDir.getParent());
        log.info("DB_URL no está definido: iniciando PostgreSQL embebido en el puerto {} (datos en {})",
                settings.port(), dataDir);
        EmbeddedPostgres pg;
        try {
            pg = EmbeddedPostgres.builder()
                    .setPort(settings.port())
                    .setDataDirectory(dataDir)
                    .setCleanDataDirectory(false)
                    .start();
        } catch (IllegalStateException e) {
            if (e.getMessage() != null && e.getMessage().contains("could not lock")) {
                throw new IllegalStateException("""

                        ==========================================================================
                         AulaQuiz ya se está ejecutando en este equipo (la base de datos embebida
                         está en uso). Cierra la otra ventana o terminal del backend e inténtalo
                         de nuevo. Si no hay otra abierta, reinicia el equipo.
                        ==========================================================================
                        """, e);
            }
            throw e;
        }
        try (Connection c = pg.getPostgresDatabase().getConnection(); Statement st = c.createStatement()) {
            try (ResultSet rs = st.executeQuery("SELECT 1 FROM pg_database WHERE datname = '" + EMBEDDED_DB_NAME + "'")) {
                if (!rs.next()) {
                    st.execute("CREATE DATABASE " + EMBEDDED_DB_NAME);
                    log.info("Base de datos '{}' creada en el PostgreSQL embebido", EMBEDDED_DB_NAME);
                }
            }
        }
        return pg;
    }

    /**
     * Convierte URLs del tipo postgres://user:pass@host:port/db?sslmode=require a JDBC.
     */
    static JdbcTarget normalize(String url, String username, String password) {
        if (url.startsWith("jdbc:")) {
            return new JdbcTarget(url, username, password);
        }
        if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
            URI uri = URI.create(url);
            String user = username;
            String pass = password;
            if (uri.getUserInfo() != null) {
                String[] parts = uri.getUserInfo().split(":", 2);
                if (user == null || user.isBlank()) {
                    user = parts[0];
                }
                if ((pass == null || pass.isBlank()) && parts.length > 1) {
                    pass = parts[1];
                }
            }
            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String query = uri.getRawQuery() != null ? "?" + uri.getRawQuery() : "";
            String jdbc = "jdbc:postgresql://" + uri.getHost() + ":" + port + uri.getRawPath() + query;
            return new JdbcTarget(jdbc, user, pass);
        }
        throw new IllegalStateException("DB_URL debe empezar por jdbc:postgresql://, postgres:// o postgresql://");
    }

    record JdbcTarget(String jdbcUrl, String username, String password) {
    }

    /** Mantiene la referencia al servidor embebido para detenerlo al cerrar la aplicación. */
    private static final class EmbeddedHolder {
        private static EmbeddedPostgres instance;

        private static void stop() {
            if (instance != null) {
                try {
                    instance.close();
                } catch (IOException e) {
                    log.warn("No se pudo detener PostgreSQL embebido: {}", e.getMessage());
                }
                instance = null;
            }
        }
    }
}
