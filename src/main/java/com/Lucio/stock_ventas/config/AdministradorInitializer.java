
package com.Lucio.stock_ventas.config;

import com.Lucio.stock_ventas.usuario.Rol;
import com.Lucio.stock_ventas.usuario.Usuario;
import com.Lucio.stock_ventas.usuario.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdministradorInitializer {

    @Value("${app.admin.username}")
    private String username;

    @Value("${app.admin.password}")
    private String password;

    @Bean
    public CommandLineRunner crearAdministrador(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {

            if (usuarioRepository.existsByUsername(username)) {
                System.out.println("El administrador inicial ya existe.");
                return;
            }

            if (password == null || password.isBlank()) {
                throw new IllegalStateException(
                        "La contraseña inicial del administrador no está configurada."
                );
            }

            Usuario admin = new Usuario();
            admin.setUsername(username);
            admin.setPassword(passwordEncoder.encode(password));
            admin.setRol(Rol.ADMIN);
            admin.setActivo(true);

            usuarioRepository.save(admin);

            System.out.println("Administrador inicial creado correctamente.");
        };
    }
}
