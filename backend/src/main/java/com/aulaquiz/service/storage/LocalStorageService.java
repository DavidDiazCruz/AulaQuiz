package com.aulaquiz.service.storage;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/**
 * Guarda los archivos en una carpeta del servidor y los expone en /uploads/**.
 * Útil en desarrollo; en hosting gratuito el disco suele ser efímero, por eso existe Cloudinary.
 */
public class LocalStorageService implements StorageService {

    private final Path root;
    private final String publicBaseUrl;

    public LocalStorageService(String localDir, String publicBaseUrl) {
        this.root = Path.of(localDir).toAbsolutePath().normalize();
        this.publicBaseUrl = publicBaseUrl == null ? "" : publicBaseUrl.replaceAll("/+$", "");
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo crear la carpeta de archivos " + root, e);
        }
    }

    @Override
    public String store(byte[] content, String extension, String contentType) {
        String name = UUID.randomUUID() + "." + extension;
        Path target = root.resolve(name).normalize();
        if (!target.startsWith(root)) {
            throw new IllegalArgumentException("Ruta de archivo inválida");
        }
        try {
            Files.write(target, content);
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo guardar el archivo", e);
        }
        return publicBaseUrl + "/uploads/" + name;
    }

    @Override
    public String providerName() {
        return "local";
    }

    public Path getRoot() {
        return root;
    }
}
