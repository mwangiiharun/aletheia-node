// Mock for node-vault
const mockRead = jest.fn();
const mockHealth = jest.fn();

const mockVault = jest.fn().mockImplementation(() => ({
  read: mockRead,
  health: mockHealth
}));

// Export default for default import
export default mockVault;

// Export mock functions so tests can access them
export { mockRead, mockHealth };
