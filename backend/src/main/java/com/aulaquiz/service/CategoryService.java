package com.aulaquiz.service;

import com.aulaquiz.dto.CategoryDtos.CategoryDto;
import com.aulaquiz.dto.CategoryDtos.CategoryRequest;
import com.aulaquiz.entity.Category;
import com.aulaquiz.exception.ApiException;
import com.aulaquiz.repository.CategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> findAll() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(CategoryDto::from).toList();
    }

    @Transactional
    public CategoryDto create(CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Ya existe una categoría con ese nombre");
        }
        Category category = new Category(name, blankToNull(request.description()),
                request.color() != null ? request.color() : "#5B5BF0",
                request.icon() != null ? request.icon() : "bi-book");
        return CategoryDto.from(categoryRepository.save(category));
    }

    @Transactional
    public CategoryDto update(Long id, CategoryRequest request) {
        Category category = get(id);
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw ApiException.conflict("Ya existe una categoría con ese nombre");
        }
        category.setName(name);
        category.setDescription(blankToNull(request.description()));
        if (request.color() != null) {
            category.setColor(request.color());
        }
        if (request.icon() != null) {
            category.setIcon(request.icon());
        }
        return CategoryDto.from(category);
    }

    @Transactional
    public void delete(Long id) {
        // Las trivias asociadas quedan sin categoría (ON DELETE SET NULL).
        categoryRepository.delete(get(id));
    }

    public Category findOptional(Long id) {
        return id == null ? null : get(id);
    }

    private Category get(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Categoría no encontrada"));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
