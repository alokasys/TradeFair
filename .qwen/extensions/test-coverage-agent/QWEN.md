# Test Coverage Agent

Automated agent for improving test coverage in the MindMesh monorepo.

## Usage

The agent can be invoked to:
1. Analyze current coverage gaps
2. Write targeted tests for uncovered files
3. Run the test suite and verify coverage improves

## Principles

- Only writes tests, never modifies source code
- Focuses on meaningful coverage (business logic, branches, error paths)
- Excludes CLI scripts and entry-points that are infrastructure, not logic
- Uses Vitest with proper mocking for database/HTTP dependencies
- Targets 95% coverage across the API module
