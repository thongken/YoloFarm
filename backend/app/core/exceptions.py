class DomainError(Exception):
    """Base class for domain-level exceptions."""


class NotFoundError(DomainError):
    """Raised when an entity is not found."""


class ConflictError(DomainError):
    """Raised when a conflict occurs."""
