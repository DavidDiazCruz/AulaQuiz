package com.aulaquiz.service.storage;

import com.aulaquiz.config.AppProperties;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

/**
 * Sube imágenes a Cloudinary (plan gratuito) usando su API REST con firma SHA-1.
 * Se activa con STORAGE_PROVIDER=cloudinary y las variables CLOUDINARY_*.
 */
public class CloudinaryStorageService implements StorageService {

    private final AppProperties.Cloudinary config;
    private final RestClient restClient;

    public CloudinaryStorageService(AppProperties.Cloudinary config) {
        this.config = config;
        this.restClient = RestClient.builder().baseUrl("https://api.cloudinary.com/v1_1/" + config.cloudName()).build();
    }

    @Override
    public String store(byte[] content, String extension, String contentType) {
        long timestamp = System.currentTimeMillis() / 1000;
        String folder = config.folder() == null || config.folder().isBlank() ? "aulaquiz" : config.folder();
        String toSign = "folder=" + folder + "&timestamp=" + timestamp + config.apiSecret();

        MultiValueMap<String, Object> form = new LinkedMultiValueMap<>();
        form.add("file", new ByteArrayResource(content) {
            @Override
            public String getFilename() {
                return UUID.randomUUID() + "." + extension;
            }
        });
        form.add("api_key", config.apiKey());
        form.add("timestamp", String.valueOf(timestamp));
        form.add("folder", folder);
        form.add("signature", sha1(toSign));

        Map<?, ?> response = restClient.post()
                .uri("/image/upload")
                .contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form)
                .retrieve()
                .body(Map.class);
        if (response == null || response.get("secure_url") == null) {
            throw new IllegalStateException("Cloudinary no devolvió la URL del archivo");
        }
        return response.get("secure_url").toString();
    }

    @Override
    public String providerName() {
        return "cloudinary";
    }

    private static String sha1(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
