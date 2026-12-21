package com.comcon;

import static org.junit.jupiter.api.Assertions.*;

import com.comcon.exception.BadRequestException;
import com.comcon.exception.ResourceNotFoundException;
import com.comcon.service.CompanyLogoService;
import com.comcon.service.CompanyLogoValidator;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.Base64;
import java.util.List;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

class CompanyLogoServiceTests {
    private JdbcTemplate jdbc;
    private SingleConnectionDataSource ds;
    private CompanyLogoService logos;
    private static final byte[] WEBP = Base64.getDecoder().decode(
        "UklGRjoAAABXRUJQVlA4IC4AAACQAQCdASoCAAIAAUAmJaACdLoAA5gA/vtV4/+lwf/S4P/pcH/pcH8bss4bpAAA");

    @BeforeEach
    void prepareDatabase() {
        ds = new SingleConnectionDataSource("jdbc:h2:mem:" + UUID.randomUUID()
            + ";MODE=PostgreSQL", "sa", "", true);
        jdbc = new JdbcTemplate(ds);
        jdbc.execute("CREATE TABLE companies (id BIGINT PRIMARY KEY)");
        jdbc.execute("INSERT INTO companies VALUES (1), (2)");
        new ResourceDatabasePopulator(new ClassPathResource("db/migration/V3__company_logos.sql")).execute(ds);
        logos = new CompanyLogoService(new NamedParameterJdbcTemplate(ds));
    }

    @AfterEach
    void closeDatabase() { ds.destroy(); }

    private byte[] image(String format, int width, int height) throws Exception {
        var output = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), format, output));
        return output.toByteArray();
    }

    @Test
    void decodesAllSupportedFormatsAndNormalizesWebp() throws Exception {
        assertEquals("image/png", CompanyLogoValidator.decode(image("png", 12, 12)).contentType());
        assertEquals("image/jpeg", CompanyLogoValidator.decode(image("jpeg", 12, 12)).contentType());
        assertEquals("image/png", CompanyLogoValidator.decode(WEBP).contentType());
    }

    @Test
    void rejectsInvalidEmptyLargeAndDisallowedImages() throws Exception {
        assertThrows(BadRequestException.class, () -> CompanyLogoValidator.decode(new byte[0]));
        assertThrows(BadRequestException.class, () -> CompanyLogoValidator.decode("<svg></svg>".getBytes()));
        assertThrows(BadRequestException.class, () -> CompanyLogoValidator.decode(image("gif", 12, 12)));
        assertThrows(BadRequestException.class, () -> CompanyLogoValidator.decode(image("png", 2049, 2)));
        assertThrows(MaxUploadSizeExceededException.class, () -> CompanyLogoValidator.decode(new byte[CompanyLogoValidator.MAX_BYTES + 1]));
    }

    @Test
    void replacesWithoutDuplicateAndDoesNotTrustMimeType() throws Exception {
        // Filename and claimed MIME type are not used to determine the response type.
        logos.upload(1L, new MockMultipartFile("file", "renamed.jpg", "image/jpeg", WEBP));
        assertTrue(logos.hasLogo(1L));
        assertEquals("image/png", logos.getLogo(1L).contentType());
        assertEquals(java.util.Set.of(1L), logos.uploadedLogoIds(List.of(1L, 2L)));
        logos.upload(1L, new MockMultipartFile("file", "logo.jpg", "image/jpeg", image("jpeg", 4, 4)));
        assertEquals("image/jpeg", logos.getLogo(1L).contentType());
        assertEquals(1L, jdbc.queryForObject("SELECT COUNT(*) FROM company_logos", Long.class));
        logos.remove(1L);
        logos.remove(1L);
        assertFalse(logos.hasLogo(1L));
        assertThrows(ResourceNotFoundException.class, () -> logos.getLogo(1L));
    }

    @Test
    void cascadesDeletionAndRejectsUnknownCompany() {
        var file = new MockMultipartFile("file", "logo.webp", "image/webp", WEBP);
        assertThrows(ResourceNotFoundException.class, () -> logos.upload(999L, file));
        assertThrows(ResourceNotFoundException.class, () -> logos.remove(999L));
        logos.upload(1L, file);
        jdbc.update("DELETE FROM companies WHERE id = 1");
        assertFalse(logos.hasLogo(1L));
    }
}
