import React, { useState } from "react";
import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  useToast,
} from "@chakra-ui/react";
import axios from "axios";
import { useAuth } from "./AuthContext";

interface RegisterPopupProps {
  isOpen: boolean; // Controls whether the modal is open
  onClose: () => void; // Function to close the modal
}

const RegisterPopup: React.FC<RegisterPopupProps> = ({ isOpen, onClose }) => {
  const toast = useToast();
  const { register } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    address: "",
    phone: "",
    nic: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;
    const username = formData.username.trim();
    if (!username || !formData.password.trim() || new TextEncoder().encode(formData.password).length > 72) {
      toast({ title: "Check your registration details",
        description: "Enter a username and a password of at most 72 bytes.", status: "error" });
      return;
    }
    setIsLoading(true);
    try {
      // Register the user
      await register(
        username,
        formData.password,
        formData.address,
        formData.phone,
        formData.nic
      );

      toast({
        title: "Registration Successful",
        description: `Welcome, ${formData.username}!`,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setFormData({ username: "", password: "", address: "", phone: "", nic: "" });
      onClose();
    } catch (error) {
      const response = axios.isAxiosError(error) ? error.response : undefined;
      const detail = typeof response?.data === "string" ? response.data : response?.data?.message;
      const errorMessage = response?.status === 409 ? "This username is already in use. Try another username or sign in."
        : response?.status === 400 ? detail || "Check the registration fields and try again."
        : "The backend could not complete registration. Check that Docker Compose is running and BACKEND_URL points to its port.";

      toast({
        title: "Registration Failed",
        description: errorMessage,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent as="form" onSubmit={handleSubmit}>
        <ModalHeader>Register</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FormControl isRequired>
            <FormLabel>Username</FormLabel>
            <Input
              name="username"
              autoComplete="username"
              maxLength={255}
              value={formData.username}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl isRequired mt={4}>
            <FormLabel>Password</FormLabel>
            <Input
              type="password"
              name="password"
              autoComplete="new-password"
              value={formData.password}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mt={4}>
            <FormLabel>Address</FormLabel>
            <Input
              name="address" maxLength={255}
              value={formData.address}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mt={4}>
            <FormLabel>Phone</FormLabel>
            <Input
              name="phone" maxLength={255}
              value={formData.phone}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mt={4}>
            <FormLabel>NIC</FormLabel>
            <Input
              name="nic" maxLength={255}
              value={formData.nic}
              onChange={handleChange}
            />
          </FormControl>
        </ModalBody>

        <ModalFooter>
          <Button
            colorScheme="blue"
            type="submit"
            isLoading={isLoading}
          >
            Register
          </Button>
          <Button onClick={onClose} ml={3}>
            Cancel
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default RegisterPopup;