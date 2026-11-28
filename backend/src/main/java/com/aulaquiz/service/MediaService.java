package com.aulaquiz.service;

import com.aulaquiz.config.AppProperties;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.service.storage.StorageService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

/**
 * Valida imágenes (tipo declarado, firma binaria real y tamaño) antes de almacenarlas.
 */
@Service
public class MediaService {

    private static final Logger log = LoggerFactory.getLogger(MediaService.class);
    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", "jpg",
            "image/png", "png",
            "image/gif", "gif",
            "image/webp", "webp");

    private final StorageService storage;
    private final long maxBytes;

    public MediaService(StorageService storage, AppProperties props) {
        this.storage = storage;
        this.maxBytes = props.storage().maxImageBytes();
    }

    public String storeImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("Selecciona una imagen");
        }
        if (file.getSize() > maxBytes) {
            throw ApiException.badRequest("La imagen supera el tamaño máximo de 5 MB");
        }
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase();
        String extension = ALLOWED.get(contentType);
        if (extension == null) {
            throw ApiException.badRequest("Formato no permitido. Usa JPG, PNG, GIF o WEBP");
        }
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw ApiException.badRequest("No se pudo leer el archivo");
        }
        String detected = detectType(bytes);
        if (!contentType.equals(detected)) {
            throw ApiException.badRequest("El contenido del archivo no corresponde a una imagen válida");
        }
        try {
            return storage.store(bytes, extension, contentType);
        } catch (RuntimeException e) {
            log.error("Error almacenando imagen con el proveedor {}", storage.providerName(), e);
            throw new ApiException(org.springframework.http.HttpStatus.BAD_GATEWAY,
                    "No se pudo guardar la imagen. Intenta de nuevo más tarde.");
        }
    }

    /** Detecta el tipo real por los primeros bytes (magic numbers). */
    static String detectType(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return "image/gif";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return "unknown";
    }
}
