package edu.cit.atillo.circulend.features.users;

import edu.cit.atillo.circulend.features.shared.dto.ApiResponse;
import edu.cit.atillo.circulend.features.users.dto.ChangePasswordRequestDTO;
import edu.cit.atillo.circulend.features.users.dto.UserResponseDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/user")
@CrossOrigin(origins = "http://localhost:5173", allowedHeaders = "*")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponseDTO>> me() {
        return ResponseEntity.ok(ApiResponse.success(userService.getCurrentUser()));
    }

    @PatchMapping(value = "/me/avatar", consumes = {"multipart/form-data"})
    public ResponseEntity<ApiResponse<UserResponseDTO>> uploadAvatar(
            @RequestPart("file") MultipartFile file
    ) {
        return ResponseEntity.ok(ApiResponse.success(userService.updateCurrentUserAvatar(file)));
    }

    @DeleteMapping("/me/avatar")
    public ResponseEntity<ApiResponse<UserResponseDTO>> removeAvatar() {
        return ResponseEntity.ok(ApiResponse.success(userService.removeCurrentUserAvatar()));
    }

    @PatchMapping("/me/password")
    public ResponseEntity<ApiResponse<String>> changePassword(
            @RequestBody ChangePasswordRequestDTO request
    ) {
        userService.changeCurrentUserPassword(request);
        return ResponseEntity.ok(ApiResponse.success("Password updated successfully."));
    }
}
