"""Local recruiter records. Candidate identity is independent of each search assignment."""

import re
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
    baseline: Text = ""
    criteria: Text = ""


class Evidence(Record):
    source: Annotated[str, Field(min_length=1, max_length=2048)]
    excerpt: Text
    date: CalendarDate | None = None


class Contact(Record):
    id: Key
    name: Name
    channel: Text
    location: Annotated[str, Field(max_length=240)] = ""
    evidence: list[Evidence] = Field(max_length=250)


class ContributionReview(Record):
    source: Annotated[str, Field(min_length=1, max_length=2048)]
    title: Annotated[str, Field(max_length=320)]
    login: Annotated[str, Field(max_length=39)]
    account: Annotated[str, Field(max_length=20)]
    sha: Annotated[str, Field(max_length=40)]
    files: Text
    signals: Annotated[str, Field(max_length=80)]
    checked: CalendarDate
    notes: Text
    outcome: Literal["pending", "clarify", "supported", "conflict"]

    @model_validator(mode="after")
    def check_commit(self) -> Self:
        if any((self.account, self.login, self.sha, self.files, self.signals)):
            if not (re.fullmatch(r"https://github\.com/[a-z0-9][a-z0-9-]{0,38}/(?!\.{1,2}/)[a-z0-9_.-]{1,100}/pull/[1-9][0-9]{0,10}/?", self.source, re.I | re.ASCII)
                    and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9-]{0,38}", self.login)
                    and re.fullmatch(r"[0-9]+", self.account)
                    and re.fullmatch(r"[a-f0-9]{40}", self.sha) and self.files):
                raise ValueError("Invalid contribution reference")
        return self


class Lead(Record):
    reviews: list[ContributionReview] = Field(default_factory=list, max_length=50)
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
        if len({r.source.lower() for r in self.reviews}) != len(self.reviews):
            raise ValueError("Duplicate review")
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
