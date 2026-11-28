package com.aulaquiz.service.storage;

/**
 * Abstracción de almacenamiento de archivos. Permite cambiar de disco local a un servicio externo
 * (Cloudinary) mediante la variable STORAGE_PROVIDER sin modificar el resto de la aplicación.
 * Los archivos nunca se guardan dentro de PostgreSQL: solo se almacena su URL.
 */
public interface StorageService {

    /**
     * @return URL pública (absoluta o relativa a la API) del archivo almacenado.
     */
    String store(byte[] content, String extension, String contentType);

    String providerName();
}
