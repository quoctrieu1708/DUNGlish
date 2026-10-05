package com.etm.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.net.URI;

@Configuration
public class DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    @Value("${spring.datasource.url:}")
    private String rawUrl;

    @Value("${spring.datasource.username:}")
    private String rawUsername;

    @Value("${spring.datasource.password:}")
    private String rawPassword;

    @Value("${spring.datasource.hikari.maximum-pool-size:10}")
    private int maxPoolSize;

    @Value("${spring.datasource.hikari.minimum-idle:2}")
    private int minIdle;

    @Bean
    @Primary
    public DataSource dataSource() {
        // Priority: SPRING_DATASOURCE_URL -> DATABASE_URL (Render default) -> rawUrl -> default local
        String dbUrl = System.getenv("SPRING_DATASOURCE_URL");
        if (dbUrl == null || dbUrl.isBlank()) {
            dbUrl = System.getenv("DATABASE_URL");
        }
        if (dbUrl == null || dbUrl.isBlank()) {
            dbUrl = rawUrl;
        }
        if (dbUrl == null || dbUrl.isBlank()) {
            dbUrl = "jdbc:mysql://localhost:3306/etm_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true";
        }

        String username = System.getenv("SPRING_DATASOURCE_USERNAME");
        if (username == null || username.isBlank()) {
            username = rawUsername;
        }

        String password = System.getenv("SPRING_DATASOURCE_PASSWORD");
        if (password == null || password.isBlank()) {
            password = rawPassword;
        }

        String jdbcUrl = dbUrl.trim();

        // If URL is in standard cloud URI format (postgres://, postgresql://, or mysql://)
        if (jdbcUrl.startsWith("postgres://") || jdbcUrl.startsWith("postgresql://") || jdbcUrl.startsWith("mysql://")) {
            try {
                URI uri = new URI(jdbcUrl);
                String scheme = uri.getScheme();
                String driverPrefix = scheme.startsWith("postgres") ? "postgresql" : "mysql";
                int port = uri.getPort();
                if (port == -1) {
                    port = scheme.startsWith("postgres") ? 5432 : 3306;
                }

                String userInfo = uri.getUserInfo();
                if (userInfo != null && !userInfo.isBlank()) {
                    String[] parts = userInfo.split(":", 2);
                    if (username == null || username.isBlank()) {
                        username = parts[0];
                    }
                    if (parts.length > 1 && (password == null || password.isBlank())) {
                        password = parts[1];
                    }
                }

                String path = uri.getPath();
                if (path == null || path.isBlank()) {
                    path = "/etm_db";
                }

                String query = uri.getQuery();
                StringBuilder formattedUrl = new StringBuilder();
                formattedUrl.append("jdbc:").append(driverPrefix).append("://")
                        .append(uri.getHost()).append(":").append(port)
                        .append(path);

                if (query != null && !query.isBlank()) {
                    formattedUrl.append("?").append(query);
                } else if ("mysql".equals(driverPrefix)) {
                    formattedUrl.append("?useSSL=true&verifyServerCertificate=true&serverTimezone=UTC");
                }

                jdbcUrl = formattedUrl.toString();
                log.info("Transformed Cloud Database URI into valid JDBC URL: jdbc:{}://{}:{}{}",
                        driverPrefix, uri.getHost(), port, path);
            } catch (Exception e) {
                log.warn("Failed to parse URI: {}, prepending jdbc: prefix directly", jdbcUrl);
                if (!jdbcUrl.startsWith("jdbc:")) {
                    jdbcUrl = "jdbc:" + jdbcUrl;
                }
            }
        } else if (!jdbcUrl.startsWith("jdbc:")) {
            // If user forgot 'jdbc:' prefix, auto-prepend it
            if (jdbcUrl.contains("postgres")) {
                jdbcUrl = "jdbc:postgresql://" + jdbcUrl;
            } else {
                jdbcUrl = "jdbc:mysql://" + jdbcUrl;
            }
            log.info("Auto-prepended jdbc prefix to: {}", jdbcUrl);
        }

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        if (username != null && !username.isBlank()) {
            config.setUsername(username);
        }
        if (password != null && !password.isBlank()) {
            config.setPassword(password);
        }

        config.setMaximumPoolSize(maxPoolSize);
        config.setMinimumIdle(minIdle);
        config.setIdleTimeout(300000);
        config.setConnectionTimeout(20000);
        config.setMaxLifetime(1200000);

        log.info("HikariDataSource initialized with JDBC URL: {}", jdbcUrl);
        return new HikariDataSource(config);
    }
}
