import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml, OxmlElement
from docx.oxml.ns import qn, nsdecls
import datetime
import os

def create_report():
    doc = Document()

    # ────────────────────────────────────────────────────────────────────────
    # DOCUMENT SETTINGS (Margins & Styles)
    # ────────────────────────────────────────────────────────────────────────
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)

    # Base Colors
    COLOR_PRIMARY = RGBColor(30, 41, 59)      # Slate Blue (#1E293B)
    COLOR_SECONDARY = RGBColor(180, 83, 9)    # Amber/Gold (#B45309)
    COLOR_TEXT = RGBColor(51, 65, 85)         # Charcoal (#334155)
    COLOR_MUTED = RGBColor(100, 116, 139)     # Cool Grey (#64748B)

    # Base Paragraph Style Modification
    normal_style = doc.styles['Normal']
    normal_style.font.name = 'Calibri'
    normal_style.font.size = Pt(11)
    normal_style.font.color.rgb = COLOR_TEXT

    # ────────────────────────────────────────────────────────────────────────
    # HELPERS FOR STYLING
    # ────────────────────────────────────────────────────────────────────────
    def set_font(run, name='Calibri', size=Pt(11), color=None, bold=False, italic=False):
        run.font.name = name
        run.font.size = size
        if color:
            run.font.color.rgb = color
        run.bold = bold
        run.italic = italic

    def add_styled_heading(text, level, space_before=18, space_after=6):
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(space_before)
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.keep_with_next = True
        
        if level == 1:
            run = p.add_run(text)
            set_font(run, name='Georgia', size=Pt(18), color=COLOR_PRIMARY, bold=True)
            # Add horizontal line below heading 1
            p_line = doc.add_paragraph()
            p_line.paragraph_format.space_before = Pt(0)
            p_line.paragraph_format.space_after = Pt(12)
            run_line = p_line.add_run("━" * 50)
            set_font(run_line, name='Calibri', size=Pt(8), color=COLOR_SECONDARY)
        elif level == 2:
            run = p.add_run(text)
            set_font(run, name='Georgia', size=Pt(14), color=COLOR_SECONDARY, bold=True)
        elif level == 3:
            run = p.add_run(text)
            set_font(run, name='Georgia', size=Pt(12), color=COLOR_PRIMARY, bold=True, italic=True)
        return p

    def add_paragraph(text="", space_after=6, line_spacing=1.15, indent=0, bold_prefix=None):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(space_after)
        p.paragraph_format.line_spacing = line_spacing
        if indent > 0:
            p.paragraph_format.left_indent = Inches(indent)
            
        if bold_prefix:
            run_pfx = p.add_run(bold_prefix)
            set_font(run_pfx, name='Calibri', size=Pt(11), color=COLOR_PRIMARY, bold=True)
            
        run = p.add_run(text)
        set_font(run, name='Calibri', size=Pt(11), color=COLOR_TEXT)
        return p

    def add_bullet(text, bold_prefix=None):
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.line_spacing = 1.15
        
        if bold_prefix:
            run_pfx = p.add_run(bold_prefix)
            set_font(run_pfx, name='Calibri', size=Pt(11), color=COLOR_PRIMARY, bold=True)
            
        run = p.add_run(text)
        set_font(run, name='Calibri', size=Pt(11), color=COLOR_TEXT)
        return p

    def add_callout(text, title="NOTE"):
        p = doc.add_paragraph()
        p.paragraph_format.left_indent = Inches(0.5)
        p.paragraph_format.right_indent = Inches(0.5)
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(12)
        
        # Shade cell XML manually
        pPr = p._element.get_or_add_pPr()
        pbdr = parse_xml(f'<w:pBdr {nsdecls("w")}><w:left w:val="single" w:sz="24" w:space="8" w:color="B45309"/></w:pBdr>')
        pPr.append(pbdr)
        shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="FFFBEB"/>')
        pPr.append(shd)
        
        run_title = p.add_run(f"[{title}] ")
        set_font(run_title, name='Calibri', size=Pt(10), color=COLOR_SECONDARY, bold=True)
        run_text = p.add_run(text)
        set_font(run_text, name='Calibri', size=Pt(10), color=COLOR_TEXT, italic=True)

    def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
        tcPr = cell._element.get_or_add_tcPr()
        tcMar = OxmlElement('w:tcMar')
        for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
            node = OxmlElement(f'w:{m}')
            node.set(qn('w:w'), str(val))
            node.set(qn('w:type'), 'dxa')
            tcMar.append(node)
        tcPr.append(tcMar)

    def set_cell_background(cell, hex_color):
        tcPr = cell._element.get_or_add_tcPr()
        shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
        tcPr.append(shd)

    def set_table_borders(table):
        tblPr = table._element.xpath('w:tblPr')
        if tblPr:
            borders = parse_xml(
                f'<w:tblBorders {nsdecls("w")}>\n'
                f'  <w:top w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>\n'
                f'  <w:bottom w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>\n'
                f'  <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E2E8F0"/>\n'
                f'  <w:insideV w:val="none"/>\n'
                f'  <w:left w:val="none"/>\n'
                f'  <w:right w:val="none"/>\n'
                f'</w:tblBorders>'
            )
            tblPr[0].append(borders)

    # ────────────────────────────────────────────────────────────────────────
    # TITLE PAGE
    # ────────────────────────────────────────────────────────────────────────
    for _ in range(4):
        doc.add_paragraph()
        
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_title = p_title.add_run("LEAP CERTIFICATE PLATFORM")
    set_font(run_title, name='Georgia', size=Pt(28), color=COLOR_PRIMARY, bold=True)
    p_title.paragraph_format.space_after = Pt(8)
    
    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_sub = p_sub.add_run("Ledger-Enabled Academic & Professional Certification")
    set_font(run_sub, name='Calibri', size=Pt(14), color=COLOR_SECONDARY, italic=True)
    p_sub.paragraph_format.space_after = Pt(48)
    
    p_line = doc.add_paragraph()
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_line = p_line.add_run("━" * 30)
    set_font(run_line, name='Calibri', size=Pt(10), color=COLOR_SECONDARY)
    p_line.paragraph_format.space_after = Pt(48)
    
    p_report = doc.add_paragraph()
    p_report.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run_report = p_report.add_run("FINAL PROJECT REPORT & TECHNICAL SPECIFICATIONS")
    set_font(run_report, name='Calibri', size=Pt(12), color=COLOR_PRIMARY, bold=True)
    p_report.paragraph_format.space_after = Pt(140)
    
    p_meta = doc.add_paragraph()
    p_meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    metadata = [
        ("Prepared For:", "Woxsen University Academic Board & Industry Stakeholders"),
        ("Date:", datetime.date.today().strftime("%B %d, %Y")),
        ("Version:", "1.0.0 (Production-Ready Release)"),
        ("Classification:", "Technical Documentation (Restricted)"),
        ("Project Identifier:", "LEAP-PROD-2026")
    ]
    for label, val in metadata:
        run_l = p_meta.add_run(f"{label} ")
        set_font(run_l, name='Calibri', size=Pt(9.5), color=COLOR_MUTED, bold=True)
        run_v = p_meta.add_run(f"{val}\n")
        set_font(run_v, name='Calibri', size=Pt(9.5), color=COLOR_TEXT)
        
    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 1: EXECUTIVE SUMMARY
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("1. Executive Summary", 1)
    
    add_paragraph(
        "The LEAP (Ledger-Enabled Academic & Professional) Certificate Platform is a production-grade, "
        "full-stack credential management system designed to address the challenges of academic integrity, "
        "document forgery, and manual credentials auditing. In modern higher education and online learning, "
        "verifying achievements requires significant manual effort and is vulnerable to falsification. "
        "LEAP provides an automated, secure, and tamper-proof pipeline to issue certificates and verify them publicly."
    )
    
    add_paragraph(
        "By utilizing a hybrid architecture, the platform balances high-performance web operations with the absolute trust "
        "of decentralized technologies. High-frequency user states, course structures, and progress trackers are managed in "
        "a traditional relational database, while certificates are stored persistently in decentralized storage (IPFS) and "
        "cryptographically registered on an immutable ledger (Hyperledger Besu). This ensures that while user experience "
        "remains fast and interactive, certificates can be publicly verified with zero dependence on the database."
    )
    
    add_styled_heading("Key Value Propositions", 3)
    add_bullet("Absolute Immutability: Once a certificate is registered on the blockchain, it cannot be modified or forged.", "On-chain Records — ")
    add_bullet("Decentralized Storage: PDFs and metadata are stored on IPFS, removing single points of failure.", "IPFS Anchoring — ")
    add_bullet("Gasless Transactions: By deploying a private Hyperledger Besu network running QBFT consensus, transaction costs are eliminated.", "Zero-Gas Ledger — ")
    add_bullet("Frictionless UX: Students do not need to install browser wallets (like MetaMask) or hold crypto; all operations are signed server-side.", "Server-Signed Minting — ")
    add_bullet("Instant Verification: Employers and third parties can instantly audit certificates via a public URL, with zero authentication required.", "Public Verification — ")

    add_callout(
        "The LEAP platform represents a strategic transition away from centralized credentialing databases, which are "
        "vulnerable to SQL injections, administrative tampering, and system outages, toward a decentralized ledger design.",
        "STRATEGIC VISION"
    )

    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 2: SYSTEM ARCHITECTURE & TECH STACK
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("2. System Architecture & Tech Stack", 1)
    
    add_paragraph(
        "LEAP is organized as a monorepo consisting of a NestJS backend (split into 10 cohesive modules), "
        "a Next.js 14 frontend utilizing the modern App Router, and a Hardhat workspace for Solidity contract compilation "
        "and deployment. The system employs Docker Compose to orchestrate local infrastructure including PostgreSQL, "
        "Redis, and a multi-node private Hyperledger Besu blockchain network."
    )
    
    add_styled_heading("Core Technology Stack", 2)
    
    # Create Table
    table = doc.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table)
    
    # Format Header Row
    hdr_cells = table.rows[0].cells
    headers = ["Layer", "Technology", "Role & Capability"]
    widths = [Inches(1.5), Inches(2.0), Inches(3.0)]
    
    for i, title in enumerate(headers):
        cell = hdr_cells[i]
        cell.width = widths[i]
        set_cell_background(cell, "1E293B")
        set_cell_margins(cell, top=120, bottom=120, left=150, right=150)
        p = cell.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        run = p.add_run(title)
        set_font(run, name='Calibri', size=Pt(10), color=RGBColor(255, 255, 255), bold=True)
        
    # Table Data
    tech_data = [
        ("Frontend UI", "Next.js 14, React, TailwindCSS, Axios", "Role-based dashboards, course catalog, responsive UI, public verification view."),
        ("Backend Server", "Node.js, NestJS, TypeORM", "REST API architecture, JWT authentication, auto-grading, IPFS/blockchain event listeners."),
        ("Smart Contracts", "Solidity (v0.8.20), Hardhat", "Cryptographic registry logic, ownership access control, and revoke functionalities."),
        ("Distributed Ledger", "Hyperledger Besu (QBFT)", "Private Ethereum network, instant transaction finality, zero-gas fee execution."),
        ("File Storage", "IPFS (Pinata Pinning API)", "Decentralized storage of generated certificate PDFs and structural JSON metadata."),
        ("Relational Cache", "PostgreSQL (v15)", "Transactional storage for user credentials, course catalog structure, and enrollments."),
        ("Task Orchestrator", "Redis, EventEmitter2", "In-memory caching and event emission pipelines for background processing."),
        ("Infrastructure", "Docker & Docker Compose", "Local development orchestration and deployment containment.")
    ]
    
    # Set header row XML to repeat on next pages
    trPr = table.rows[0]._element.get_or_add_trPr()
    trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    
    for layer, tech, desc in tech_data:
        row_cells = table.add_row().cells
        data = [layer, tech, desc]
        for i, text in enumerate(data):
            cell = row_cells[i]
            cell.width = widths[i]
            set_cell_margins(cell, top=100, bottom=100, left=150, right=150)
            set_cell_background(cell, "F8FAFC" if i == 0 else "FFFFFF")
            p = cell.paragraphs[0]
            run = p.add_run(text)
            set_font(run, name='Calibri', size=Pt(9.5))
            
    doc.add_paragraph() # Spacing
    
    add_styled_heading("The Certificate Lifecycle Flow", 2)
    
    add_paragraph(
        "The generation and registration of a credential is fully automated and event-driven. "
        "The sequential pipeline operates as follows:"
    )
    
    add_bullet("Student Completes Exam: The student finishes the final exam for an enrolled course. The UI posts answers to the backend API.", "1. Submission — ")
    add_bullet("Auto-Grading Engine: NestJS ExamsService grades the submission. If the score is >= passing_score, an 'exam.passed' event is emitted.", "2. Grading — ")
    add_bullet("Asynchronous Listener: CertificatesService intercepts the event and creates a database log with status 'pending'.", "3. Event Trigger — ")
    add_bullet("PDF Generation: PdfService utilizes Puppeteer to load a premium, gold-and-dark themed HTML layout, compiles it, and renders a PDF.", "4. Rendering — ")
    add_bullet("IPFS Upload: The PDF and metadata JSON are uploaded to IPFS using Pinata API, securing a permanent cryptographic Content Identifier (CID).", "5. Decentralization — ")
    add_bullet("On-Chain Minting: BlockchainService signs an Ethereum transaction sending the ID, CID, and recipient metadata to the CertificateRegistry contract.", "6. Ledging — ")
    add_bullet("Local DB Sync: Once the transaction is mined, the local database record status is updated to 'issued', capturing the Tx Hash and block number.", "7. Finalization — ")
    add_bullet("Student Notification: The student is notified, and the certificate is immediately viewable on their profile and via a public verification URL.", "8. Access — ")

    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 3: SMART CONTRACT SPECIFICATIONS
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("3. Smart Contract Specifications", 1)
    
    add_paragraph(
        "At the core of the LEAP project's trust model is the CertificateRegistry.sol smart contract. "
        "Written in Solidity (v0.8.20), it acts as the decentralized single source of truth. The contract is deployed "
        "on a private Hyperledger Besu instance running Istanbul Byzantine Fault Tolerant (QBFT) consensus."
    )
    
    add_styled_heading("Core Data Structures", 2)
    add_paragraph("The registry stores each credential as an on-chain struct containing minimal but critical audit details:")
    
    add_callout(
        "struct Certificate {\n"
        "    string  certificateId;   // Unique cert ID (e.g. CERT-2026-X8Y1)\n"
        "    string  studentName;     // Student's full name\n"
        "    string  courseName;      // Name of the completed course\n"
        "    string  institution;     // Issuing institution name (e.g. Woxsen University)\n"
        "    string  ipfsHash;        // IPFS CID of the certificate PDF\n"
        "    uint256 issueDate;       // Unix timestamp of issuance\n"
        "    bool    revoked;         // True if certificate has been revoked\n"
        "}",
        "SOLIDITY STRUCT"
    )
    
    add_paragraph(
        "Storing the full PDF binary on-chain is cost-prohibitive and computationally inefficient. "
        "By storing only the IPFS CID (hash), the system keeps the blockchain database lightweight "
        "while ensuring that the document's content remains immutable—since any modification to the PDF "
        "would alter the IPFS hash, immediately breaking the verification validation."
    )

    add_styled_heading("Key Smart Contract Functions", 2)
    
    add_paragraph("", bold_prefix="• issueCertificate: ")
    add_paragraph(
        "Accepts certificate parameters, verifies that the certificateId does not already exist (ensuring idempotency), "
        "writes the struct, and appends the certificateId to the student's history mapping. Emits CertificateIssued. Restricted to onlyIssuer.",
        indent=0.25
    )
    
    add_paragraph("", bold_prefix="• verifyCertificate: ")
    add_paragraph(
        "A view function that returns the full Certificate struct and a boolean validation flag indicating if the certificate "
        "exists and has not been revoked. Open to public access, requiring zero transaction fees or authentication.",
        indent=0.25
    )
    
    add_paragraph("", bold_prefix="• revokeCertificate: ")
    add_paragraph(
        "Enables the contract owner or an authorized backend issuer to flag a certificate as revoked. Revocation "
        "is permanent and emits a CertificateRevoked event with the cancellation reason.",
        indent=0.25
    )
    
    add_paragraph("", bold_prefix="• getStudentCertificates: ")
    add_paragraph(
        "Allows external queries to retrieve the array of certificate identifiers issued to a specific student UUID.",
        indent=0.25
    )

    add_styled_heading("Access Control & Security Model", 2)
    add_paragraph(
        "The contract inherits custom modifier control systems to split capabilities. The Owner (typically the administrator "
        "who deployed the contract) is authorized to manage the registry. An authorizedIssuers mapping is maintained "
        "to allow the backend NestJS node to sign transactions. Only addresses in this mapping can call write methods like "
        "issueCertificate and revokeCertificate. This ensures that unauthorized client-side nodes cannot commit certificates directly."
    )

    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 4: BACKEND & FRONTEND MODULES BREAKDOWN
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("4. Software Modules Breakdown", 1)
    
    add_paragraph(
        "The LEAP software platform is structured to support scaling, security, and clear separation of concerns. "
        "The tables below detail the backend modular design and the frontend route organization."
    )
    
    add_styled_heading("NestJS Backend Architecture (apps/backend)", 2)
    
    table_be = doc.add_table(rows=1, cols=3)
    table_be.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table_be)
    
    hdr_be = table_be.rows[0].cells
    widths_be = [Inches(1.5), Inches(2.0), Inches(3.0)]
    
    for i, title in enumerate(["Module", "Primary Components", "Key Responsibilities"]):
        cell = hdr_be[i]
        cell.width = widths_be[i]
        set_cell_background(cell, "1E293B")
        set_cell_margins(cell, top=120, bottom=120, left=150, right=150)
        p = cell.paragraphs[0]
        run = p.add_run(title)
        set_font(run, name='Calibri', size=Pt(10), color=RGBColor(255, 255, 255), bold=True)
        
    be_modules = [
        ("Auth Module", "AuthController, AuthService, JwtStrategy, LocalStrategy", "Handles signups, logins, and issues JWT tokens. Implements role-based route protection."),
        ("Users Module", "UsersController, UsersService, UserEntity", "Manages user registrations, role definitions (student, admin), and profile updates."),
        ("Courses Module", "CoursesController, CoursesService, CourseEntity, LessonEntity", "Allows admin users to create courses, add/delete lessons, and publish catalogs."),
        ("Enrollments Module", "EnrollmentsController, EnrollmentsService, EnrollmentEntity", "Tracks student course enrollments. Implements database constraints to prevent double enrollment."),
        ("Progress Module", "ProgressController, ProgressService, ProgressEntity", "Monitors student progress through course lessons. Unlocks final exam at 100% completion."),
        ("Exams Module", "ExamsController, ExamsService, ExamEntity, SubmissionEntity", "Manages quiz databases, auto-grades exams, and fires event triggers on passing runs."),
        ("Certificates Module", "CertificatesController, CertificatesService, CertificateEntity", "Event-driven service that generates PDF, initiates IPFS uploads, and updates registry states."),
        ("Blockchain Module", "BlockchainService, ethers.js, Hardhat Configs", "Connects to Besu RPC. Handles private key loading, transaction signing, and smart contract calls."),
        ("Ipfs Module", "IpfsService, Pinata SDK/Axios Integration", "Manages multi-part form data uploads for certificate PDFs and metadata JSONs to IPFS nodes."),
        ("Verification Module", "VerificationController, VerificationService", "Public API endpoints that read blockchain records directly to display trust details without auth.")
    ]
    
    # Set header row repeat
    trPr_be = table_be.rows[0]._element.get_or_add_trPr()
    trPr_be.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    
    for name, comps, resp in be_modules:
        row = table_be.add_row().cells
        for i, text in enumerate([name, comps, resp]):
            cell = row[i]
            cell.width = widths_be[i]
            set_cell_margins(cell, top=100, bottom=100, left=150, right=150)
            set_cell_background(cell, "F8FAFC" if i == 0 else "FFFFFF")
            p = cell.paragraphs[0]
            run = p.add_run(text)
            set_font(run, name='Calibri', size=Pt(9.5))

    doc.add_paragraph() # Spacing
    
    add_styled_heading("Next.js Frontend Architecture (apps/frontend)", 2)
    
    table_fe = doc.add_table(rows=1, cols=3)
    table_fe.alignment = WD_TABLE_ALIGNMENT.CENTER
    set_table_borders(table_fe)
    
    hdr_fe = table_fe.rows[0].cells
    for i, title in enumerate(["Route / View", "Components", "Target Audience & Flow"]):
        cell = hdr_fe[i]
        cell.width = widths_be[i]
        set_cell_background(cell, "1E293B")
        set_cell_margins(cell, top=120, bottom=120, left=150, right=150)
        p = cell.paragraphs[0]
        run = p.add_run(title)
        set_font(run, name='Calibri', size=Pt(10), color=RGBColor(255, 255, 255), bold=True)
        
    fe_routes = [
        ("/login", "LoginForm, OAuth (optional)", "Authenticates user credentials and redirects based on database role (Student -> /student; Admin -> /admin)."),
        ("/register", "RegistrationForm", "Registers new students or instructors, initializing profiles in the database."),
        ("/student/dashboard", "StatsPanel, RecentActivity, ProgressRing", "Displays student analytics (enrolled courses, certificates earned, lessons completed)."),
        ("/student/courses", "CourseGrid, CourseCard, EnrollButton", "Allows students to browse the published course catalog and enroll with one click."),
        ("/student/certificates", "CertificateList, DownloadPdfBtn, VerifyLink", "Displays all certificates earned by the student, with options to download or copy share links."),
        ("/admin/dashboard", "PlatformStats, MetricsCard, Charts", "Overview of platform health: total active students, course count, and issued certificates."),
        ("/admin/courses", "CourseBuilder, LessonEditor, ExamCreator", "Admin-only view for creating and updating courses, publishing materials, and customizing exams."),
        ("/verify/[id]", "PublicVerifyPanel, BlockchainDetails, StatusBadge", "Public routing page that reads ID from URL and loads contract records directly from the ledger.")
    ]
    
    # Set header row repeat
    trPr_fe = table_fe.rows[0]._element.get_or_add_trPr()
    trPr_fe.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
    
    for route, comps, flow in fe_routes:
        row = table_fe.add_row().cells
        for i, text in enumerate([route, comps, flow]):
            cell = row[i]
            cell.width = widths_be[i]
            set_cell_margins(cell, top=100, bottom=100, left=150, right=150)
            set_cell_background(cell, "F8FAFC" if i == 0 else "FFFFFF")
            p = cell.paragraphs[0]
            run = p.add_run(text)
            set_font(run, name='Calibri', size=Pt(9.5))

    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 5: OPERATIONAL & INSTALLATION GUIDE
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("5. Operational & Installation Guide", 1)
    
    add_paragraph(
        "Setting up the LEAP platform requires configuring the local Docker environment to host "
        "the database and blockchain nodes, followed by compiling the Solidity contracts, and running "
        "the NestJS and Next.js applications."
    )
    
    add_styled_heading("Environment Variables Configuration", 2)
    add_paragraph(
        "A `.env` file must be created at the root of the project workspace. The configuration "
        "directs core backend connections:"
    )
    
    add_callout(
        "# DATABASE CONFIGURATION\n"
        "DATABASE_URL=postgresql://postgres:postgres@localhost:5432/leap\n\n"
        "# BLOCKCHAIN CONFIGURATION\n"
        "RPC_PROVIDER_URL=http://localhost:8545\n"
        "SIGNER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80\n"
        "CERTIFICATE_REGISTRY_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3\n\n"
        "# STORAGE CONFIGURATION (IPFS Pinata)\n"
        "PINATA_API_KEY=your_pinata_api_key\n"
        "PINATA_SECRET_API_KEY=your_pinata_secret_key\n"
        "PINATA_JWT=your_pinata_jwt_token",
        "ENVIRONMENT FILE (.env)"
    )

    add_styled_heading("Step-by-Step Installation", 2)
    
    add_paragraph("", bold_prefix="Step 1: Install Workspace Dependencies")
    add_paragraph("Run the following terminal commands to install package libraries for all parts of the monorepo:", indent=0.25)
    add_paragraph("npm install\ncd apps/backend && npm install\ncd ../frontend && npm install\ncd ../../smart-contracts && npm install", indent=0.5, line_spacing=1.0)
    
    add_paragraph("", bold_prefix="Step 2: Orchestrate PostgreSQL and Redis")
    add_paragraph("Spin up local relational databases using Docker Compose:", indent=0.25)
    add_paragraph("docker-compose -f infrastructure/docker/docker-compose.yml up postgres redis -d", indent=0.5, line_spacing=1.0)
    
    add_paragraph("", bold_prefix="Step 3: Orchestrate Hyperledger Besu Network")
    add_paragraph("Launch the multi-node private blockchain network running under QBFT consensus:", indent=0.25)
    add_paragraph("docker-compose -f infrastructure/docker/docker-compose.besu.yml up -d", indent=0.5, line_spacing=1.0)
    
    add_paragraph("", bold_prefix="Step 4: Compile and Deploy Smart Contracts")
    add_paragraph("Compile the Solidity registry contract and deploy it onto the running Besu local network:", indent=0.25)
    add_paragraph("cd smart-contracts && npm run deploy", indent=0.5, line_spacing=1.0)
    add_paragraph("Note: Copy the contract address printed in the terminal and write it to CERTIFICATE_REGISTRY_ADDRESS in the root .env file.", indent=0.25)

    add_paragraph("", bold_prefix="Step 5: Run Development Servers")
    add_paragraph("Open two terminal terminals to launch backend and frontend servers:", indent=0.25)
    add_paragraph("Terminal 1 (Backend): cd apps/backend && npm run dev\nTerminal 2 (Frontend): cd apps/frontend && npm run dev", indent=0.5, line_spacing=1.0)
    
    add_paragraph("", bold_prefix="Step 6: Open Interfaces")
    add_paragraph("Verify development server operation: Frontend is accessible at http://localhost:3000, and the Backend API is open at http://localhost:3001/api/v1.", indent=0.25)

    doc.add_page_break()

    # ────────────────────────────────────────────────────────────────────────
    # SECTION 6: SECURITY, SCALABILITY & RECOMMENDATIONS
    # ────────────────────────────────────────────────────────────────────────
    add_styled_heading("6. Security, Scalability & Recommendations", 1)
    
    add_paragraph(
        "To ready the LEAP system for production, key infrastructure and security "
        "mechanisms must be hardened. The following topics outline critical recommendations."
    )
    
    add_styled_heading("Key Custody & Signer Security", 2)
    add_paragraph(
        "In the current development build, the backend signer key (`SIGNER_PRIVATE_KEY`) is stored "
        "as a raw plaintext hexadecimal string in the `.env` file. This presents a severe security risk. "
        "In a production deployment, the backend must integrate with a secure hardware module or Key Management Service:"
    )
    add_bullet("AWS KMS / HashiCorp Vault: Configure the NestJS BlockchainService to route transaction signing requests to a remote Key Management Service, keeping the private key isolated.", "1. HSM Integration — ")
    add_bullet("Secret Rotation: Ensure rotation policies are active on AWS KMS to protect against signer exploitation.", "2. Rotation — ")
    add_bullet("Access Controls: Implement IAM restrictions so that only the production NestJS server instance is authorized to sign.", "3. Permissions — ")

    add_styled_heading("Database & Blockchain Synchronization", 2)
    add_paragraph(
        "In a production state, TypeORM's `synchronize: true` setting must be set to `false`. "
        "Schema updates should be managed using TypeORM migrations. This protects data integrity by preventing "
        "automatic alterations to live production tables."
    )
    
    add_styled_heading("Transaction Queue Management", 2)
    add_paragraph(
        "Currently, blockchain transactions are signed and submitted directly in the HTTP request-response lifecycle. "
        "If transaction volume spikes, or if the blockchain network suffers temporary latency, this can block backend execution "
        "and throw timeout errors to the client. We recommend introducing a transaction queue:"
    )
    add_bullet("BullMQ / Redis Queue: Put certificate signing requests into a Redis-backed queue. A background worker picks up requests, submits the transactions, and updates PostgreSQL on confirmation.", "1. Queue System — ")
    add_bullet("Retry Policies: Configure the queue to retry transactions if they fail due to network timeouts or RPC dropouts.", "2. Fault Tolerance — ")

    add_styled_heading("Decentralized Identity (DID) Integration", 2)
    add_paragraph(
        "A future roadmap enhancement for the LEAP platform is integration with W3C Decentralized Identifiers (DIDs). "
        "This would allow students to hold their own digital identity profiles, signing certificates locally, "
        "and transferring credentials into decentralized wallets (like Metamask or custom mobile credential apps), "
        "fully aligning the LEAP platform with Web3 standards."
    )

    # ────────────────────────────────────────────────────────────────────────
    # SAVE DOCUMENT
    # ────────────────────────────────────────────────────────────────────────
    output_filename = "LEAP_Project_Final_Report.docx"
    doc.save(output_filename)
    print(f"Report generated successfully: {output_filename}")
    return output_filename

if __name__ == "__main__":
    create_report()
