package com.aulaquiz.config;

import com.aulaquiz.entity.AnswerOption;
import com.aulaquiz.entity.Category;
import com.aulaquiz.entity.Question;
import com.aulaquiz.entity.QuestionType;
import com.aulaquiz.entity.RoleName;
import com.aulaquiz.entity.Trivia;
import com.aulaquiz.entity.TriviaStatus;
import com.aulaquiz.entity.User;
import com.aulaquiz.repository.CategoryRepository;
import com.aulaquiz.repository.RoleRepository;
import com.aulaquiz.repository.TriviaRepository;
import com.aulaquiz.repository.UserRepository;
import com.aulaquiz.service.AccessCodeGenerator;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

/**
 * Datos iniciales:
 * <ul>
 *   <li>Administrador definido por ADMIN_EMAIL / ADMIN_PASSWORD (forma segura de crear administradores).</li>
 *   <li>Datos de demostración opcionales (SEED_DEMO_DATA=true). Quedan marcados con demo=true en la base
 *       de datos y se muestran con la etiqueta "Demo" en la interfaz.</li>
 * </ul>
 */
@Component
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    public static final String DEMO_PASSWORD = "AulaQuiz2026";

    private final AppProperties props;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CategoryRepository categoryRepository;
    private final TriviaRepository triviaRepository;
    private final PasswordEncoder passwordEncoder;
    private final AccessCodeGenerator codeGenerator;

    public DataSeeder(AppProperties props, UserRepository userRepository, RoleRepository roleRepository,
                      CategoryRepository categoryRepository, TriviaRepository triviaRepository,
                      PasswordEncoder passwordEncoder, AccessCodeGenerator codeGenerator) {
        this.props = props;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.categoryRepository = categoryRepository;
        this.triviaRepository = triviaRepository;
        this.passwordEncoder = passwordEncoder;
        this.codeGenerator = codeGenerator;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedAdminFromEnvironment();
        if (props.seed().demoData()) {
            seedDemoData();
        }
    }

    private void seedAdminFromEnvironment() {
        String email = props.admin().email();
        String password = props.admin().password();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return;
        }
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalized)) {
            return;
        }
        if (password.length() < 8) {
            log.warn("ADMIN_PASSWORD debe tener al menos 8 caracteres; no se creó el administrador");
            return;
        }
        userRepository.save(new User(props.admin().fullName(), normalized, passwordEncoder.encode(password),
                roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow()));
        log.info("Administrador creado: {}", normalized);
    }

    private void seedDemoData() {
        if (userRepository.existsByEmail("docente@aulaquiz.demo")) {
            return;
        }
        log.info("Creando datos de demostración (SEED_DEMO_DATA=true)");
        demoUser("Administración Demo", "admin@aulaquiz.demo", RoleName.ROLE_ADMIN);
        User teacher = demoUser("Profesora Demo", "docente@aulaquiz.demo", RoleName.ROLE_TEACHER);
        demoUser("Estudiante Demo", "estudiante@aulaquiz.demo", RoleName.ROLE_STUDENT);
        demoUser("Estudiante Demo Dos", "estudiante2@aulaquiz.demo", RoleName.ROLE_STUDENT);

        List<Category> categories = categoryRepository.findAllByOrderByNameAsc();
        Category science = find(categories, "Ciencias Naturales");
        Category geography = find(categories, "Geografía");
        Category tech = find(categories, "Tecnología");

        Trivia solar = demoTrivia("Demo · El Sistema Solar", "Repaso rápido sobre planetas y astronomía básica.", science, teacher);
        solar.addQuestion(mc("¿Cuál es el planeta más grande del Sistema Solar?", 20, "Júpiter",
                List.of("Júpiter", "Saturno", "Neptuno", "Tierra"), "Júpiter es más de 300 veces más masivo que la Tierra."));
        solar.addQuestion(tf("El Sol es una estrella.", 15, true, "El Sol es una estrella de tipo G."));
        solar.addQuestion(mc("¿Qué planeta es conocido como el planeta rojo?", 20, "Marte",
                List.of("Venus", "Marte", "Mercurio", "Urano"), "Su color se debe al óxido de hierro de su superficie."));
        solar.addQuestion(tf("La Luna tiene luz propia.", 15, false, "La Luna refleja la luz del Sol."));
        solar.addQuestion(mc("¿Cuántos planetas tiene el Sistema Solar?", 20, "8",
                List.of("7", "8", "9", "10"), "Desde 2006 Plutón se clasifica como planeta enano."));
        publish(solar);

        Trivia capitals = demoTrivia("Demo · Capitales de América", "Identifica las capitales de países del continente.", geography, teacher);
        capitals.addQuestion(mc("¿Cuál es la capital de Colombia?", 20, "Bogotá",
                List.of("Medellín", "Bogotá", "Cali", "Cartagena"), null));
        capitals.addQuestion(mc("¿Cuál es la capital de Canadá?", 20, "Ottawa",
                List.of("Toronto", "Vancouver", "Ottawa", "Montreal"), null));
        capitals.addQuestion(tf("La capital de Brasil es Río de Janeiro.", 15, false, "La capital es Brasilia desde 1960."));
        capitals.addQuestion(mc("¿Cuál es la capital de Perú?", 20, "Lima",
                List.of("Cusco", "Lima", "Arequipa", "Quito"), null));
        publish(capitals);

        Trivia draft = demoTrivia("Demo · Fundamentos de programación (borrador)",
                "Ejemplo de trivia en borrador: los estudiantes no la ven hasta que se publique.", tech, teacher);
        draft.addQuestion(mc("¿Qué estructura repite un bloque mientras se cumple una condición?", 30, "while",
                List.of("if", "while", "switch", "return"), null));
        triviaRepository.save(draft);
    }

    private User demoUser(String name, String email, RoleName role) {
        User user = new User(name, email, passwordEncoder.encode(DEMO_PASSWORD), roleRepository.findByName(role).orElseThrow());
        user.setDemo(true);
        return userRepository.save(user);
    }

    private Trivia demoTrivia(String title, String description, Category category, User owner) {
        Trivia trivia = new Trivia(title, description, category, owner);
        trivia.setDemo(true);
        position = 0;
        return trivia;
    }

    private void publish(Trivia trivia) {
        trivia.setAccessCode(codeGenerator.generateUniqueCode());
        trivia.setStatus(TriviaStatus.PUBLISHED);
        trivia.setPublishedAt(Instant.now());
        triviaRepository.save(trivia);
    }

    private Question mc(String text, int seconds, String correct, List<String> options, String explanation) {
        Question q = base(QuestionType.MULTIPLE_CHOICE, text, seconds, explanation);
        for (int i = 0; i < options.size(); i++) {
            q.addOption(new AnswerOption(options.get(i), options.get(i).equals(correct), i));
        }
        return q;
    }

    private Question tf(String text, int seconds, boolean answer, String explanation) {
        Question q = base(QuestionType.TRUE_FALSE, text, seconds, explanation);
        q.addOption(new AnswerOption("Verdadero", answer, 0));
        q.addOption(new AnswerOption("Falso", !answer, 1));
        return q;
    }

    private int position = 0;

    private Question base(QuestionType type, String text, int seconds, String explanation) {
        Question q = new Question();
        q.setType(type);
        q.setText(text);
        q.setTimeLimitSeconds(seconds);
        q.setPoints(1000);
        q.setExplanation(explanation);
        q.setPosition(position++);
        return q;
    }

    private static Category find(List<Category> categories, String name) {
        return categories.stream().filter(c -> c.getName().equals(name)).findFirst().orElse(null);
    }
}
