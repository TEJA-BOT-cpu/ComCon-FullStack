package com.comcon.service;

import com.comcon.exception.BadRequestException;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Locale;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

/** Decodes the actual file and writes a fresh image, without the original metadata. */
public final class CompanyLogoValidator {
    public static final int MAX_BYTES = 2 * 1024 * 1024;
    public static final int MAX_DIMENSION = 2048;

    private CompanyLogoValidator() {}

    public record Logo(String contentType, byte[] data) {}

    public static Logo validate(MultipartFile file) {
        if (file.isEmpty()) throw new BadRequestException("Choose a non-empty logo image.");
        if (file.getSize() > MAX_BYTES) throw new MaxUploadSizeExceededException(MAX_BYTES);
        try {
            return decode(file.getBytes());
        } catch (IOException ex) {
            throw new BadRequestException("The logo image could not be read.");
        }
    }

    public static Logo decode(byte[] bytes) {
        if (bytes.length == 0) throw new BadRequestException("Choose a non-empty logo image.");
        if (bytes.length > MAX_BYTES) throw new MaxUploadSizeExceededException(MAX_BYTES);
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new BadRequestException("Only valid PNG, JPEG and WebP images are supported.");
            ImageReader reader = readers.next();
            try {
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!format.equals("png") && !format.equals("jpeg") && !format.equals("webp")) {
                    throw new BadRequestException("Only PNG, JPEG and WebP images are supported.");
                }
                reader.setInput(input, true, true);
                if (reader.getWidth(0) < 1 || reader.getHeight(0) < 1 ||
                    reader.getWidth(0) > MAX_DIMENSION || reader.getHeight(0) > MAX_DIMENSION) {
                    throw new BadRequestException("Logo dimensions must not exceed 2048 × 2048 pixels.");
                }
                // Reject decoder warnings (including some truncated files), not just invalid extensions.
                reader.addIIOReadWarningListener((source, warning) -> {
                    throw new BadRequestException("The logo image is damaged or incomplete.");
                });
                var image = reader.read(0);
                if (image == null) throw new BadRequestException("The logo image could not be decoded.");
                String output = format.equals("jpeg") ? "jpeg" : "png";
                try (var encoded = new ByteArrayOutputStream()) {
                    if (!ImageIO.write(image, output, encoded)) {
                        throw new BadRequestException("The logo image could not be converted.");
                    }
                    byte[] clean = encoded.toByteArray();
                    if (clean.length > MAX_BYTES) {
                        throw new BadRequestException("The processed logo exceeds 2 MB. Reduce its dimensions and retry.");
                    }
                    return new Logo("image/" + output, clean);
                }
            } finally {
                reader.dispose();
            }
        } catch (BadRequestException ex) {
            throw ex;
        } catch (IOException | RuntimeException ex) {
            throw new BadRequestException("The logo image is invalid or could not be decoded.");
        }
    }
}
