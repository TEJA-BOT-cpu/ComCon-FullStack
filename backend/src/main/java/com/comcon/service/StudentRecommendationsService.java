package com.comcon.service;

import com.comcon.dto.PlacementSearchRequest;
import com.comcon.dto.StudentRecommendationsResponse;
import com.comcon.dto.StudentRecommendationsResponse.EligibilityStatus;
import com.comcon.dto.StudentRecommendationsResponse.Recommendation;
import com.comcon.exception.BadRequestException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentRecommendationsService {
    private final NamedParameterJdbcTemplate jdbc;
    private final StudentPersonalizationService profiles;
    private final PlacementSearchService search;

    public StudentRecommendationsService(NamedParameterJdbcTemplate jdbc, StudentPersonalizationService profiles, PlacementSearchService search) {
        this.jdbc = jdbc;
        this.profiles = profiles;
        this.search = search;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public StudentRecommendationsResponse recommend(Long userId, Integer year, int page, int size) {
        if (year != null && (year < 1990 || year > 2100)) throw new BadRequestException("Invalid placement year.");
        if (page < 0 || size < 1 || size > 50) throw new BadRequestException("Page must be non-negative and size must be 1–50.");
        List<Integer> years = jdbc.queryForList("""
            SELECT DISTINCT d.placement_year FROM placement_drives d
            JOIN placement_job_roles r ON r.drive_id=d.id ORDER BY d.placement_year DESC
            """, Map.of(), Integer.class);
        Integer selected = year != null ? year : years.stream().findFirst().orElse(null);
        var profile = profiles.getProfile(userId);
        List<Recommendation> rows = new ArrayList<>();
        if (selected != null && years.contains(selected)) {
            // Rank an entire selected placement year, not just the current page.
            // Reuse the existing role search's bounded tag queries.
            for (int batch = 0; ; batch++) {
                var result = search.search(new PlacementSearchRequest(null,null,null,null,selected,
                    null,null,null,null,null,null,null,null,null,batch,100));
                result.items().forEach(role -> rows.add(StudentEligibilityMatcher.match(profile, role)));
                if (batch + 1 >= result.totalPages()) break;
            }
        }
        rows.sort(Comparator.comparing(Recommendation::eligibilityStatus)
            .thenComparing(Recommendation::skillMatchPercent, Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(r -> r.role().companyName(), String.CASE_INSENSITIVE_ORDER)
            .thenComparing(r -> r.role().roleId()));
        long meets = rows.stream().filter(r -> r.eligibilityStatus() == EligibilityStatus.MEETS_LISTED_CRITERIA).count();
        long review = rows.stream().filter(r -> r.eligibilityStatus() == EligibilityStatus.REVIEW_REQUIRED).count();
        long total = rows.size(), pages = (total + size - 1) / size;
        int start = (int) Math.min((long) page * size, total);
        int end = (int) Math.min((long) start + size, total);
        return new StudentRecommendationsResponse(years, selected, List.copyOf(rows.subList(start, end)),
            page, size, total, pages, meets, review, total - meets - review);
    }
}
