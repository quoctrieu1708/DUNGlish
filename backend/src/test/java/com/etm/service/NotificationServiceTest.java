package com.etm.service;

import com.etm.model.Notification;
import com.etm.model.NotificationType;
import com.etm.model.User;
import com.etm.repository.NotificationRepository;
import com.etm.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.messaging.simp.SimpMessagingTemplate;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private SimpMessagingTemplate messagingTemplate;

    @InjectMocks
    private NotificationService notificationService;

    @Test
    void testCreateAndSend() {
        User u = User.builder().id(1L).username("test").build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(u));
        Notification n = Notification.builder().id(1L).title("T").user(u).build();
        when(notificationRepository.save(any())).thenReturn(n);

        notificationService.createAndSend(1L, "T", "M", NotificationType.SYSTEM, null);

        verify(notificationRepository).save(any());
        verify(messagingTemplate).convertAndSendToUser(any(), any(), any());
    }
}
