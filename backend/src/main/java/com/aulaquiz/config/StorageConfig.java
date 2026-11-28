package com.aulaquiz.config;

import com.aulaquiz.service.storage.CloudinaryStorageService;
import com.aulaquiz.service.storage.LocalStorageService;
import com.aulaquiz.service.storage.StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

@Configuration
public class StorageConfig implements WebMvcConfigurer {

    private static final Logger log = LoggerFactory.getLogger(StorageConfig.class);

    private final AppProperties props;

    public StorageConfig(AppProperties props) {
        this.props = props;
    }

    @Bean
    public StorageService storageService() {
        if ("cloudinary".equalsIgnoreCase(props.storage().provider())) {
            if (!props.cloudinary().isConfigured()) {
                throw new IllegalStateException(
                        "STORAGE_PROVIDER=cloudinary requiere CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET");
            }
            log.info("Almacenamiento de imágenes: Cloudinary");
            return new CloudinaryStorageService(props.cloudinary());
        }
        log.info("Almacenamiento de imágenes: disco local ({})", Path.of(props.storage().localDir()).toAbsolutePath());
        return new LocalStorageService(props.storage().localDir(), props.storage().publicBaseUrl());
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String location = Path.of(props.storage().localDir()).toAbsolutePath().normalize().toUri().toString();
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location.endsWith("/") ? location : location + "/")
                .setCachePeriod(86400);
    }
}
