package com.comcon.service;

import com.comcon.exception.ResourceNotFoundException;
import com.comcon.service.CompanyLogoValidator.Logo;
import java.util.Collection;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class CompanyLogoService {
    private final NamedParameterJdbcTemplate jdbc;

    public CompanyLogoService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public Set<Long> uploadedLogoIds(Collection<Long> companyIds) {
        if (companyIds.isEmpty()) return Set.of();
        return new HashSet<>(jdbc.queryForList(
            "SELECT company_id FROM company_logos WHERE company_id IN (:ids)",
            Map.of("ids", companyIds), Long.class));
    }

    @Transactional(readOnly = true)
    public boolean hasLogo(Long id) {
        return uploadedLogoIds(Set.of(id)).contains(id);
    }

    @Transactional(readOnly = true)
    public Logo getLogo(Long id) {
        return jdbc.query("SELECT content_type, image_data FROM company_logos WHERE company_id = :id",
            Map.of("id", id), (rs, row) -> new Logo(rs.getString(1), rs.getBytes(2)))
            .stream().findFirst().orElseThrow(() -> new ResourceNotFoundException("Uploaded logo not found."));
    }

    @Transactional
    public void upload(Long id, MultipartFile file) {
        Logo logo = CompanyLogoValidator.validate(file);
        lockCompany(id);
        var params = Map.of("id", id, "type", logo.contentType(), "data", logo.data());
        if (jdbc.update("UPDATE company_logos SET content_type = :type, image_data = :data WHERE company_id = :id", params) == 0) {
            jdbc.update("INSERT INTO company_logos(company_id, content_type, image_data) VALUES (:id, :type, :data)", params);
        }
    }

    @Transactional
    public void remove(Long id) {
        lockCompany(id);
        jdbc.update("DELETE FROM company_logos WHERE company_id = :id", Map.of("id", id));
    }

    // Serialize concurrent uploads/removals and avoid racing against company deletion.
    private void lockCompany(Long id) {
        if (jdbc.queryForList("SELECT id FROM companies WHERE id = :id FOR UPDATE",
            Map.of("id", id), Long.class).isEmpty()) {
            throw new ResourceNotFoundException("Company not found with id: " + id);
        }
    }
}
