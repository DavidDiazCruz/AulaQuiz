package com.aulaquiz.repository;

import com.aulaquiz.entity.Question;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findByTrivia_IdOrderByPositionAsc(Long triviaId);

    Optional<Question> findByIdAndTrivia_Id(Long id, Long triviaId);

    long countByTrivia_Id(Long triviaId);

    @Query("select coalesce(max(q.position), -1) from Question q where q.trivia.id = :triviaId")
    int findMaxPosition(@Param("triviaId") Long triviaId);

    @Query("select coalesce(sum(q.points), 0) from Question q where q.trivia.id = :triviaId")
    int sumPointsByTrivia(@Param("triviaId") Long triviaId);
}
