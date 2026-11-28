package com.aulaquiz.repository;

import com.aulaquiz.entity.Trivia;
import com.aulaquiz.entity.TriviaStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TriviaRepository extends JpaRepository<Trivia, Long> {

    @Query("""
            select t from Trivia t
            left join fetch t.category
            join fetch t.owner
            where t.owner.id = :ownerId
            order by t.updatedAt desc
            """)
    List<Trivia> findByOwnerWithCategory(@Param("ownerId") Long ownerId);

    @Query("""
            select t from Trivia t
            left join fetch t.category
            join fetch t.owner
            where t.status = :status
            order by t.publishedAt desc
            """)
    List<Trivia> findByStatusWithCategory(@Param("status") TriviaStatus status);

    Optional<Trivia> findByAccessCode(String accessCode);

    boolean existsByAccessCode(String accessCode);

    long countByOwner_Id(Long ownerId);

    long countByOwner_IdAndStatus(Long ownerId, TriviaStatus status);

    long countByStatus(TriviaStatus status);

    @Query("select q.trivia.id, count(q) from Question q where q.trivia.id in :ids group by q.trivia.id")
    List<Object[]> countQuestionsByTriviaIds(@Param("ids") Collection<Long> ids);
}
