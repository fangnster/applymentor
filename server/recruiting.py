"""Local recruiter records. Candidate identity is independent of each search assignment."""

from datetime import date as CalendarDate
from typing import Annotated, Literal, Self
from pydantic import BaseModel, ConfigDict, Field, model_validator

Key = Annotated[str, Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")]
Text = Annotated[str, Field(max_length=12000)]
Name = Annotated[str, Field(min_length=1, max_length=240)]


class Record(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Role(Record):
    id: Key
    title: Name
    client: Name
    task: Name
    intake: Text = ""


class Evidence(Record):
    source: Annotated[str, Field(min_length=1, max_length=2048)]
    excerpt: Text
    date: CalendarDate | None = None


class Contact(Record):
    id: Key
    name: Name
    channel: Text
    evidence: list[Evidence] = Field(max_length=250)


class Lead(Record):
    role: Key
    contact: Key
    stage: Literal["shortlist", "contacted", "replied", "presented", "interview", "offer", "placed", "closed"]
    draft: Text
    note: Text
    next: CalendarDate | None = None
    disclosure: Text = ""
    consent_date: CalendarDate | None = None

    @model_validator(mode="after")
    def require_disclosure_for_client_stages(self) -> Self:
        if self.stage in {"presented", "interview", "offer", "placed"} and not (self.disclosure and self.consent_date):
            raise ValueError("Record candidate consent date and scope before a client stage")
        return self


class RecruitingState(Record):
    roles: list[Role] = Field(max_length=1000)
    contacts: list[Contact] = Field(max_length=10000)
    leads: list[Lead] = Field(max_length=30000)

    @model_validator(mode="after")
    def check_references(self) -> Self:
        roles = {r.id for r in self.roles}
        contacts = {c.id for c in self.contacts}
        pairs = {(lead.role, lead.contact) for lead in self.leads}
        if len(roles) != len(self.roles) or len(contacts) != len(self.contacts) or len(pairs) != len(self.leads):
            raise ValueError("Duplicate record")
        if any(lead.role not in roles or lead.contact not in contacts for lead in self.leads):
            raise ValueError("Unknown role or contact")
        return self
