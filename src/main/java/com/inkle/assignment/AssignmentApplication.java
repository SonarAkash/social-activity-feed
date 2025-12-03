package com.inkle.assignment;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.inkle.assignment.entity.User;
import com.inkle.assignment.repository.UserRepository;

@SpringBootApplication
public class AssignmentApplication {

	public static void main(String[] args) {
		SpringApplication.run(AssignmentApplication.class, args);
	}

	@Bean
	public CommandLineRunner dataLoader(UserRepository userRepo, PasswordEncoder passwordEncoder) {
		return args -> {
			// Check if our "Super User" exists
			if (!userRepo.existsByUsername("inkle_owner")) {
				User owner = new User();
				owner.setUsername("inkle_owner");
				owner.setPassword(passwordEncoder.encode("owner123")); // Default Password
				owner.setRole(User.Role.OWNER);
				
				userRepo.save(owner);
				System.out.println("✅ DEFAULT OWNER CREATED: username=inkle_owner, password=owner123");
			}
		};
	}

}
