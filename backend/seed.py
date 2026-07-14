"""
Seed script: Creates initial demo data for development.
Run: python seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from datetime import date, timedelta
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.models import *  # noqa: import all models


def seed():
    # Create tables (if not using alembic in dev)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # --- Users ---
        from app.models.user import User
        if db.query(User).count() == 0:
            users = [
                User(username="admin",       email="admin@oyakcement.com",   password_hash=get_password_hash("Admin1234!"),   full_name="Admin Kullanıcı",    role="admin"),
                User(username="bora.bey",    email="bora@oyakcement.com",    password_hash=get_password_hash("Bora1234!"),    full_name="Bora Bey",           role="grc_manager"),
                User(username="denetci",     email="audit@oyakcement.com",   password_hash=get_password_hash("Audit1234!"),   full_name="Denetim Uzmanı",     role="auditor"),
                User(username="risk.sahibi", email="risk@oyakcement.com",    password_hash=get_password_hash("Risk1234!"),    full_name="Risk Sorumlusu",     role="risk_owner"),
                User(username="izleyici",    email="viewer@oyakcement.com",  password_hash=get_password_hash("View1234!"),    full_name="Görüntüleyici",      role="viewer"),
            ]
            db.add_all(users)
            db.commit()
            print("✅ Users created")

        # --- Regulations (ISO 27001 sample) ---
        from app.models.regulation import Regulation
        if db.query(Regulation).count() == 0:
            regulations = [
                # ISO 27001
                Regulation(framework_name="ISO 27001", article_number="A.5.1",  title="Bilgi güvenliği politikaları",             compliance_status="compliant",           created_by=1),
                Regulation(framework_name="ISO 27001", article_number="A.6.1",  title="Organizasyon güvenliği",                   compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="ISO 27001", article_number="A.8.1",  title="Varlık yönetimi sorumluluğu",              compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="ISO 27001", article_number="A.9.1",  title="Erişim kontrolü politikası",               compliance_status="compliant",           created_by=1),
                Regulation(framework_name="ISO 27001", article_number="A.12.1", title="Operasyonel prosedürler ve sorumluluklar", compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="ISO 27001", article_number="A.16.1", title="Bilgi güvenliği olaylarının yönetimi",     compliance_status="non_compliant",       created_by=1),
                # KVKK
                Regulation(framework_name="KVKK",      article_number="M.4",    title="Kişisel verilerin işlenme şartları",       compliance_status="compliant",           created_by=1),
                Regulation(framework_name="KVKK",      article_number="M.12",   title="Veri sahibinin hakları",                   compliance_status="compliant",           created_by=1),
                # NIST Cybersecurity Framework
                Regulation(framework_name="NIST CSF", article_number="ID.AM",  title="Asset Management - Varlık Yönetimi",       compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="ID.GV",  title="Governance - Yönetişim",                   compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="ID.RA",  title="Risk Assessment - Risk Değerlendirme",    compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="PR.AC",  title="Access Control - Erişim Kontrolü",         compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="PR.DS",  title="Data Security - Veri Güvenliği",           compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="PR.IP",  title="Info Protection - Bilgi Koruma Süreçleri", compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="NIST CSF", article_number="DE.AE",  title="Anomalies and Events - Anomali Tespiti",  compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="NIST CSF", article_number="DE.CM",  title="Security Monitoring - Güvenlik İzleme",    compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="NIST CSF", article_number="DE.DP",  title="Detection Processes - Tespit Süreçleri",  compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RS.RP",  title="Response Planning - Müdahale Planlaması",  compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RS.CO",  title="Communications - İletişim",                compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RS.AN",  title="Analysis - Analiz",                        compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RS.MI",  title="Mitigation - Risk Azaltma",                compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RC.RP",  title="Recovery Planning - Kurtarma Planlaması",  compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RC.IM",  title="Improvements - İyileştirmeler",            compliance_status="compliant",           created_by=1),
                Regulation(framework_name="NIST CSF", article_number="RC.CO",  title="Communications - Kurtarma İletişimi",      compliance_status="partially_compliant", created_by=1),
                # 7545 Sayılı Siber Güvenlik Kanunu
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.7",   title="Siber olay bildirim süreci",                       compliance_status="compliant",           created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.8",   title="Alınması gereken güvenlik tedbirleri",             compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.9",   title="Denetim ve bilgi-belge talep işbirliği",           compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.10",  title="Kritik altyapı tedarikçi yetkilendirme",           compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.11",  title="SOME (Siber Olaylara Müdahale Ekibi) yapılanması", compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.12",  title="Personel güvenlik soruşturması",                   compliance_status="non_compliant",       created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.15",  title="Siber güvenlik eğitim ve farkındalık",             compliance_status="partially_compliant", created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.18",  title="Sızma testi ve zafiyet taraması",                  compliance_status="compliant",           created_by=1),
                Regulation(framework_name="7545 Siber Güvenlik Kanunu", article_number="Md.20",  title="İdari para cezaları ve yaptırımlar",               compliance_status="compliant",           created_by=1),
                # EPDK
                Regulation(framework_name="EPDK",      article_number="E.1",    title="Enerji sektörü siber güvenlik gereklilikleri", compliance_status="non_compliant",  created_by=1),
            ]
            db.add_all(regulations)
            db.commit()
            print("✅ Regulations created")

        # --- Policies ---
        from app.models.policy import Policy
        if db.query(Policy).count() == 0:
            policies = [
                Policy(title="Bilgi Güvenliği Politikası",     version="2.1", status="approved",  policy_owner_id=2, created_by=2),
                Policy(title="Şifre Yönetimi Politikası",      version="1.3", status="approved",  policy_owner_id=2, created_by=2),
                Policy(title="Temiz Ekran ve Masa Politikası", version="1.0", status="draft",     policy_owner_id=2, created_by=2),
                Policy(title="Uzaktan Erişim Politikası",      version="1.1", status="approved",  policy_owner_id=2, created_by=2),
                Policy(title="Olay Yönetimi Prosedürü",        version="1.0", status="pending_approval", policy_owner_id=2, created_by=2),
            ]
            db.add_all(policies)
            db.commit()
            print("✅ Policies created")

        # --- Assets ---
        from app.models.asset import Asset
        if db.query(Asset).count() == 0:
            assets = [
                Asset(asset_type="server",         name="OYAK-DB-001",      description="Ana veritabanı sunucusu",        location="İstanbul DC",     criticality="critical",  owner_id=2, created_by=1),
                Asset(asset_type="scada",          name="SCADA-FABRIKA-01", description="Çimento üretim kontrol sistemi", location="Niğde Fabrika",   criticality="critical",  owner_id=2, created_by=1),
                Asset(asset_type="software",       name="SAP ERP",          description="Kurumsal kaynak planlama",       location="Cloud",           criticality="high",      owner_id=2, created_by=1),
                Asset(asset_type="network_device", name="CORE-SW-01",       description="Merkez omurga anahtarı",         location="İstanbul DC",     criticality="high",      owner_id=2, created_by=1),
                Asset(asset_type="data",           name="HR Veritabanı",    description="Çalışan kişisel verileri",       location="İstanbul DC",     criticality="critical",  owner_id=2, created_by=1),
            ]
            db.add_all(assets)
            db.commit()
            print("✅ Assets created")

        # --- Risks ---
        from app.models.risk import Risk
        if db.query(Risk).count() == 0:
            risks = [
                Risk(title="SCADA Sistemine Yetkisiz Erişim",     description="Fabrika üretim sistemlerine siber saldırı riski",   threat="Siber saldırgan",      vulnerability="Zayıf ağ segmentasyonu",  impact=5, likelihood=3, status="open",      owner_id=4, created_by=2),
                Risk(title="Veri Sızıntısı - Çalışan Verileri",   description="KVKK kapsamındaki kişisel verilerin ifşa riski",    threat="İç tehdit / Hacker",   vulnerability="Yetersiz erişim kontrolü", impact=4, likelihood=4, status="mitigating", owner_id=4, created_by=2),
                Risk(title="Fidye Yazılımı Saldırısı",            description="Kritik sistemlerin şifrelenmesi riski",             threat="Fidye yazılımı grubu", vulnerability="Güncel olmayan sistemler",  impact=5, likelihood=2, status="open",      owner_id=4, created_by=2),
                Risk(title="SAP Yetki İhlali",                    description="ERP sisteminde yetkisiz işlem riski",               threat="İç kullanıcı",         vulnerability="Aşırı yetkilendirme",      impact=3, likelihood=3, status="open",      owner_id=4, created_by=2),
                Risk(title="DDoS Saldırısı",                      description="Web servislerinin erişilemez hale gelmesi",          threat="Siber saldırgan",      vulnerability="Yetersiz bant genişliği",   impact=3, likelihood=2, status="accepted",  owner_id=4, created_by=2),
            ]
            db.add_all(risks)
            db.commit()
            print("✅ Risks created")

        # --- Findings ---
        from app.models.finding import Finding
        if db.query(Finding).count() == 0:
            today = date.today()
            findings = [
                Finding(audit_type="external", title="Şifre Politikası Uyumsuzluğu", description="Şifre karmaşıklık kuralları yeterince sıkı değil", severity="high", status="open", responsible_user_id=2, closure_deadline=today + timedelta(days=30), created_by=3),
                Finding(audit_type="internal", title="Güncel Olmayan Sunucu", description="Web sunucusunda 45 gündür güvenlik yaması uygulanmamış", severity="critical", status="in_progress", responsible_user_id=2, closure_deadline=today + timedelta(days=7), created_by=3),
                Finding(audit_type="external", title="Yetkisiz USB Kullanımı", description="Personel USB belleklerinin kayıt dışı kullanımı tespit edildi", severity="medium", status="open", responsible_user_id=4, closure_deadline=today + timedelta(days=45), created_by=3),
                Finding(audit_type="internal", title="Log Yönetimi Eksikliği", description="Sistem loglarının merkezi olarak toplanmadığı görüldü", severity="high", status="open", responsible_user_id=2, closure_deadline=today + timedelta(days=60), created_by=3),
                Finding(audit_type="external", title="Yedekleme Test Eksikliği", description="Yedeklerin geri yükleme testleri yapılmamış", severity="medium", status="in_progress", responsible_user_id=2, closure_deadline=today + timedelta(days=30), created_by=3),
                Finding(audit_type="internal", title="Erişim Kontrol Listesi Güncellenmemiş", description="Sistemlerdeki kullanıcı yetkileri 6 aydır gözden geçirilmemiş", severity="low", status="closed", responsible_user_id=4, closure_deadline=today - timedelta(days=10), closure_date=today - timedelta(days=5), closure_evidence="Tüm kullanıcı yetkileri gözden geçirildi ve güncellendi", created_by=3),
            ]
            db.add_all(findings)
            db.commit()
            print("✅ Findings created")

        # --- Mappings ---
        from app.models.mappings import RiskRegulationMapping, RiskPolicyMapping, RiskAssetMapping
        if db.query(RiskRegulationMapping).count() == 0:
            mappings = [
                RiskRegulationMapping(risk_id=1, regulation_id=4, created_by=2),  # SCADA → A.9.1 Erişim Kontrolü
                RiskRegulationMapping(risk_id=1, regulation_id=3, created_by=2),  # SCADA → A.8.1 Varlık Yönetimi
                RiskRegulationMapping(risk_id=2, regulation_id=7, created_by=2),  # Veri Sızıntı → KVKK M.4
                RiskRegulationMapping(risk_id=2, regulation_id=8, created_by=2),  # Veri Sızıntı → KVKK M.12
                RiskRegulationMapping(risk_id=3, regulation_id=6, created_by=2),  # Fidye → A.16.1 Olay Yönetimi
                RiskPolicyMapping(risk_id=1, policy_id=4, created_by=2),          # SCADA → Uzaktan Erişim Politikası
                RiskPolicyMapping(risk_id=2, policy_id=1, created_by=2),          # Veri Sızıntı → Bilgi Güvenliği Politikası
                RiskPolicyMapping(risk_id=3, policy_id=5, created_by=2),          # Fidye → Olay Yönetimi Prosedürü
                RiskAssetMapping(risk_id=1, asset_id=2, created_by=2),            # SCADA Risk → SCADA Varlık
                RiskAssetMapping(risk_id=2, asset_id=5, created_by=2),            # Veri Sızıntı → HR Veritabanı
                RiskAssetMapping(risk_id=3, asset_id=1, created_by=2),            # Fidye → DB Sunucu
            ]
            db.add_all(mappings)
            db.commit()
            print("✅ Risk mappings created")

        print("\n🎉 Seed tamamlandı! Demo veriler hazır.")
        print("\nKullanıcı bilgileri:")
        print("  admin      / Admin1234!")
        print("  bora.bey   / Bora1234!")
        print("  denetci    / Audit1234!")
        print("  risk.sahibi/ Risk1234!")
        print("  izleyici   / View1234!")

        # --- Organizational Context ---
        from app.models.organizational_context import InternalIssue, ExternalIssue, Stakeholder, ISMSScope
        if db.query(InternalIssue).count() == 0:
            internal_issues = [
                InternalIssue(title="Siber güvenlik farkındalık seviyesi", description="Personelin siber güvenlik bilinci artırılmalı", category="culture", impact_level="high", created_by=2),
                InternalIssue(title="Kaynak kıtlığı - BT personeli", description="Siber güvenlik ekibi yetersiz", category="resources", impact_level="critical", created_by=2),
                InternalIssue(title="Eski teknoloji altyapısı", description="Bazı sistemler end-of-life aşamasında", category="technology", impact_level="high", created_by=2),
            ]
            db.add_all(internal_issues)
            db.commit()
            print("✅ Internal Issues created")

        if db.query(ExternalIssue).count() == 0:
            external_issues = [
                ExternalIssue(title="KVKK ve GDPR uyum gereklilikleri", description="Veri koruma mevzuatı uyum zorunluluğu", category="legal", impact_level="critical", created_by=2),
                ExternalIssue(title="Artan siber saldırı tehditleri", description="Sektörel ransomware saldırıları artışta", category="technological", impact_level="critical", created_by=2),
                ExternalIssue(title="Tedarik zinciri riskleri", description="Üçüncü taraf güvenlik açıkları", category="market", impact_level="high", created_by=2),
            ]
            db.add_all(external_issues)
            db.commit()
            print("✅ External Issues created")

        if db.query(Stakeholder).count() == 0:
            stakeholders = [
                Stakeholder(name="Yönetim Kurulu", category="shareholders", requirements="Stratejik yönlendirme ve risk gözetimi", expectations="Düzenli raporlama ve büyük risklerin bildirilmesi", influence_level="high", created_by=2),
                Stakeholder(name="Çalışanlar", category="employees", requirements="Güvenli çalışma ortamı, eğitim", expectations="Kişisel verilerin korunması", influence_level="medium", created_by=2),
                Stakeholder(name="Müşteriler", category="customers", requirements="Veri gizliliği ve güvenliği", expectations="Kesintisiz hizmet, güvenli işlemler", influence_level="high", created_by=2),
                Stakeholder(name="KVKK - Kişisel Verileri Koruma Kurumu", category="regulators", requirements="KVKK uyumluluk", expectations="Yasal gerekliliklere tam uyum", influence_level="high", created_by=2),
                Stakeholder(name="IT Tedarikçileri", category="suppliers", requirements="SLA, güvenlik standartları", expectations="Güvenli ürün ve hizmetler", influence_level="medium", created_by=2),
            ]
            db.add_all(stakeholders)
            db.commit()
            print("✅ Stakeholders created")

        if db.query(ISMSScope).count() == 0:
            isms_scope = ISMSScope(
                scope_statement="OYAK Çimento A.Ş. Bilgi Güvenliği Yönetim Sistemi (BGYS), şirketin İstanbul Genel Müdürlük, Niğde ve Ankara fabrikalarındaki bilgi işlem altyapısı, ERP sistemleri, SCADA kontrol sistemleri ve ilgili iş süreçlerini kapsar.",
                included_locations="İstanbul Genel Müdürlük, Niğde Fabrikası, Ankara Fabrikası",
                included_departments="BT Departmanı, Siber Güvenlik Ekibi, Üretim IT, Finans IT, İnsan Kaynakları IT",
                included_processes="ERP yönetimi, veri merkezi operasyonları, kullanıcı erişim yönetimi, yedekleme ve felaket kurtarma, SCADA güvenliği, network güvenliği, fiziksel güvenlik",
                excluded_areas="Fabrika üretim süreçlerinin kendisi (sadece IT kontrol sistemleri dahil), Lojistik araç filosu (araç takip sistemi hariç)",
                exclusion_justification="Üretim süreçleri ISO 9001 kapsamında yönetilmektedir. Filo yönetimi outsource edilmiştir ve şirket kontrolü dışındadır.",
                boundaries="Fiziksel: Genel Müdürlük veri merkezi, fabrika kontrol odaları. Network: Kurumsal WAN, DMZ, üretim VLAN'ları. Organizasyonel: IT ve siber güvenlik fonksiyonları.",
                is_active=True,
                effective_date="2024-01-01",
                created_by=2,
                updated_by=2
            )
            db.add(isms_scope)
            db.commit()
            print("✅ ISMS Scope created")

        # --- ISMS Program & Audits ---
        from app.models.isms import AuditProgram, AuditPlan, StatementOfApplicability
        if db.query(AuditProgram).count() == 0:
            audit_program = AuditProgram(
                title="2026 Yılı İç Denetim Programı",
                description="ISO 27001 BGYS iç denetim programı - tüm kontroller kapsam içi",
                audit_year=2026,
                frequency="annual",
                scope="Tüm BGYS kapsamı (İstanbul GM + Niğde + Ankara fabrikaları)",
                status="in_progress",
                created_by=2,
                updated_by=2
            )
            db.add(audit_program)
            db.commit()

            audit_plans = [
                AuditPlan(program_id=audit_program.id, audit_area="Erişim Kontrolü (A.5, A.8)", audit_type="internal", planned_date=date(2026, 3, 15), lead_auditor_id=3, status="completed", findings_count=2, created_by=2),
                AuditPlan(program_id=audit_program.id, audit_area="Varlık Yönetimi (A.5)", audit_type="internal", planned_date=date(2026, 5, 20), lead_auditor_id=3, status="in_progress", findings_count=0, created_by=2),
                AuditPlan(program_id=audit_program.id, audit_area="Operasyonel Güvenlik (A.8)", audit_type="internal", planned_date=date(2026, 7, 10), lead_auditor_id=3, status="planned", created_by=2),
                AuditPlan(program_id=audit_program.id, audit_area="İletişim Güvenliği (A.8)", audit_type="internal", planned_date=date(2026, 9, 25), lead_auditor_id=3, status="planned", created_by=2),
                AuditPlan(program_id=audit_program.id, audit_area="Olay Yönetimi (A.6)", audit_type="internal", planned_date=date(2026, 11, 15), lead_auditor_id=3, status="planned", created_by=2),
            ]
            db.add_all(audit_plans)
            db.commit()
            print("✅ Audit Program and Plans created")

        # --- Statement of Applicability (SoA) - Ek A Kontrolleri ---
        if db.query(StatementOfApplicability).count() == 0:
            soa_controls = [
                StatementOfApplicability(control_id="A.5.1", control_title="Bilgi güvenliği için politikalar", category="organizational", is_applicable=True, implementation_status="fully_implemented", justification="BGYS politikası onaylandı ve yayınlandı", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.5.2", control_title="Bilgi güvenliği rolleri ve sorumluluklar", category="organizational", is_applicable=True, implementation_status="fully_implemented", justification="Roller tanımlandı, RACI matrisi mevcut", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.5.3", control_title="Görevlerin ayrılması", category="organizational", is_applicable=True, implementation_status="partially_implemented", justification="Kritik roller ayrıldı, bazı alanlarda iyileştirme devam ediyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.5.7", control_title="Tehdit istihbaratı", category="organizational", is_applicable=True, implementation_status="partially_implemented", justification="Temel feed'ler mevcut, gelişmiş TI entegrasyonu planlanıyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.5.10", control_title="Kabul edilebilir bilgi ve teknoloji kullanımı", category="organizational", is_applicable=True, implementation_status="fully_implemented", justification="Kullanım politikası yayınlandı ve imzalatıldı", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.6.1", control_title="Tarama ve işe alma (screening)", category="people", is_applicable=True, implementation_status="partially_implemented", justification="İK süreçleri mevcut, siber güvenlik odaklı screening ekleniyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.6.2", control_title="İstihdam sözleşme şartları", category="people", is_applicable=True, implementation_status="fully_implemented", justification="Gizlilik ve güvenlik maddeleri eklendi", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.6.3", control_title="Bilgi güvenliği farkındalığı, eğitim", category="people", is_applicable=True, implementation_status="partially_implemented", justification="Yıllık eğitim programı var, phishing simülasyonları ekleniyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.7.1", control_title="Fiziksel güvenlik çevreleri", category="physical", is_applicable=True, implementation_status="fully_implemented", justification="Veri merkezi ve sunucu odaları güvenli", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.7.2", control_title="Fiziksel giriş kontrolleri", category="physical", is_applicable=True, implementation_status="fully_implemented", justification="Kartlı geçiş, kamera sistemi mevcut", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.1", control_title="Kullanıcı endpoint cihazları", category="technological", is_applicable=True, implementation_status="partially_implemented", justification="Laptop'larda disk şifreleme var, MDM uygulaması devam ediyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.2", control_title="Ayrıcalıklı erişim hakları", category="technological", is_applicable=True, implementation_status="fully_implemented", justification="PAM çözümü devrede, periyodik gözden geçirme yapılıyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.3", control_title="Bilgi erişim kısıtlama", category="technological", is_applicable=True, implementation_status="fully_implemented", justification="Rol bazlı erişim (RBAC) uygulanıyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.5", control_title="Güvenli kimlik doğrulama", category="technological", is_applicable=True, implementation_status="partially_implemented", justification="MFA kritik sistemlerde aktif, yaygınlaştırılıyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.9", control_title="Yapılandırma yönetimi", category="technological", is_applicable=True, implementation_status="partially_implemented", justification="Baseline'lar tanımlı, otomasyon araçları kurulum aşamasında", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.10", control_title="Bilgi silme", category="technological", is_applicable=True, implementation_status="fully_implemented", justification="Veri silme prosedürü ve araçları mevcut", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.16", control_title="İzleme faaliyetleri", category="technological", is_applicable=True, implementation_status="partially_implemented", justification="SIEM mevcut, log coverage artırılıyor", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.23", control_title="Web filtreleme", category="technological", is_applicable=True, implementation_status="fully_implemented", justification="Proxy ve kategori bazlı filtreleme aktif", responsible_person_id=2, created_by=2),
                StatementOfApplicability(control_id="A.8.28", control_title="Güvenli kodlama", category="technological", is_applicable=True, implementation_status="not_implemented", justification="Geliştirme ekipleri için güvenli kodlama rehberi hazırlanıyor", responsible_person_id=2, created_by=2),
            ]
            db.add_all(soa_controls)
            db.commit()
            print("✅ Statement of Applicability (SoA) created")

        # --- ISMS Objectives & KPIs ---
        from app.models.objective import ISMSObjective, KPI, KPIMeasurement
        if db.query(ISMSObjective).count() == 0:
            objectives = [
                ISMSObjective(title="Siber olay müdahale süresini azaltma", description="Ortalama olay müdahale süresini 24 saatten 8 saate indirme", category="operational", target_value=8.0, current_value=18.0, unit="hours", target_date=date(2026, 12, 31), owner_id=2, status="in_progress", progress_percentage=40.0, created_by=2),
                ISMSObjective(title="ISO 27001 uyumluluğu %100'e çıkarma", description="Tüm Ek A kontrollerin tam uygulanması", category="compliance", target_value=100.0, current_value=75.0, unit="percentage", target_date=date(2026, 12, 31), owner_id=2, status="in_progress", progress_percentage=75.0, created_by=2),
                ISMSObjective(title="Personel farkındalık seviyesi artırma", description="Phishing test başarı oranını %95'e çıkarma", category="improvement", target_value=95.0, current_value=78.0, unit="percentage", target_date=date(2026, 6, 30), owner_id=2, status="in_progress", progress_percentage=82.0, created_by=2),
            ]
            db.add_all(objectives)
            db.commit()

            kpis = [
                KPI(objective_id=objectives[0].id, name="Ortalama Olay Müdahale Süresi", description="Siber olay tespit edildiğinde müdahale başlamasına kadar geçen süre", category="response_time", measurement_unit="hours", measurement_frequency="monthly", target_value=8.0, current_value=18.0, threshold_min=0.0, threshold_max=12.0, data_source="SIEM ve Ticketing Sistemi", responsible_person_id=2, status="at_risk", created_by=2),
                KPI(objective_id=objectives[1].id, name="Ek A Kontrol Uygulanma Oranı", description="ISO 27001 Ek A kontrollerinin uygulanma yüzdesi", category="compliance", measurement_unit="percentage", measurement_frequency="quarterly", target_value=100.0, current_value=75.0, threshold_min=80.0, threshold_max=100.0, data_source="SoA Tablosu", responsible_person_id=2, status="active", created_by=2),
                KPI(objective_id=objectives[2].id, name="Phishing Simülasyon Başarı Oranı", description="Sahte phishing testlerinde doğru davranış gösteren personel oranı", category="training", measurement_unit="percentage", measurement_frequency="monthly", target_value=95.0, current_value=78.0, threshold_min=90.0, threshold_max=100.0, data_source="Phishing Simülasyon Platformu", responsible_person_id=2, status="active", created_by=2),
                KPI(name="Sistem Availability Oranı", description="Kritik sistemlerin çalışır durumda olma oranı", category="availability", measurement_unit="percentage", measurement_frequency="monthly", target_value=99.9, current_value=99.5, threshold_min=99.0, threshold_max=100.0, data_source="Monitoring Sistemi", responsible_person_id=2, status="active", created_by=2),
                KPI(name="Aylık Güvenlik Olayı Sayısı", description="Tespit edilen güvenlik olaylarının aylık sayısı", category="security_incidents", measurement_unit="count", measurement_frequency="monthly", target_value=5.0, current_value=12.0, threshold_min=0.0, threshold_max=10.0, data_source="SIEM", responsible_person_id=2, status="at_risk", created_by=2),
            ]
            db.add_all(kpis)
            db.commit()
            print("✅ ISMS Objectives and KPIs created")

        # --- Backups ---
        from app.models.backup import Backup
        if db.query(Backup).count() == 0:
            backups = [
                Backup(
                    classification_code=5, classification_name="Çok Yüksek",
                    server_name="SAP-ERP-01", ip_address="192.168.1.10",
                    backup_type="Veeam Backup", backup_target_server="VEEAM-SERVER-01",
                    retention_period_days=365, frequency="Günlük",
                    location="İstanbul Veri Merkezi - Rack A5", responsible_person="Ahmet Yılmaz",
                    created_by=2
                ),
                Backup(
                    classification_code=4, classification_name="Yüksek",
                    server_name="HR-DB-01", ip_address="192.168.1.15",
                    backup_type="Azure Backup", backup_target_server="Azure Backup Vault",
                    retention_period_days=180, frequency="Günlük",
                    location="Azure West Europe", responsible_person="Mehmet Demir",
                    created_by=2
                ),
                Backup(
                    classification_code=3, classification_name="Orta",
                    server_name="SCADA-FAB-01", ip_address="10.0.50.100",
                    backup_type="Acronis Backup", backup_target_server="BACKUP-SRV-02",
                    retention_period_days=90, frequency="Haftalık",
                    location="Niğde Fabrika - Kontrol Odası", responsible_person="Ali Kaya",
                    created_by=2
                ),
                Backup(
                    classification_code=4, classification_name="Yüksek",
                    server_name="CRM-APP-01", ip_address="192.168.2.20",
                    backup_type="Veeam Backup", backup_target_server="VEEAM-SERVER-01",
                    retention_period_days=120, frequency="Günlük",
                    location="İstanbul Veri Merkezi - Rack B3", responsible_person="Fatma Şahin",
                    created_by=2
                ),
                Backup(
                    classification_code=2, classification_name="Düşük",
                    server_name="TEST-ENV-01", ip_address="192.168.3.50",
                    backup_type="Azure Backup", backup_target_server="Azure Backup Vault",
                    retention_period_days=30, frequency="Haftalık",
                    location="Azure North Europe", responsible_person="Can Öztürk",
                    created_by=2
                ),
                Backup(
                    classification_code=5, classification_name="Çok Yüksek",
                    server_name="MAIL-SERVER-01", ip_address="192.168.1.5",
                    backup_type="Commvault", backup_target_server="COMMVAULT-01",
                    retention_period_days=730, frequency="Saatlik",
                    location="İstanbul Veri Merkezi - Rack A1", responsible_person="Zeynep Aydın",
                    created_by=2
                ),
            ]
            db.add_all(backups)
            db.commit()
            print("✅ Backups created")

        # --- Virtual Machines ---
        from app.models.vm import VirtualMachine
        if db.query(VirtualMachine).count() == 0:
            today = date.today()
            vms = [
                VirtualMachine(vm_name="OYAK-WEB-01",  server_name="ESXi-Host-01", operating_system="Ubuntu 22.04 LTS", cpu_info="4 vCPU", ram_info="16 GB", ip_address="192.168.1.101", last_update_date=today - timedelta(days=5),  last_backup_date=today - timedelta(days=1), status="Çalışıyor", risk_level="Düşük",  created_by=2),
                VirtualMachine(vm_name="OYAK-DB-01",   server_name="ESXi-Host-01", operating_system="Windows Server 2019", cpu_info="8 vCPU", ram_info="32 GB", ip_address="192.168.1.102", last_update_date=today - timedelta(days=45), last_backup_date=today - timedelta(days=2), status="Çalışıyor", risk_level="Kritik", created_by=2),
                VirtualMachine(vm_name="OYAK-APP-01",  server_name="ESXi-Host-02", operating_system="CentOS 7",            cpu_info="6 vCPU", ram_info="24 GB", ip_address="192.168.1.103", last_update_date=today - timedelta(days=90), last_backup_date=today - timedelta(days=7), status="Çalışıyor", risk_level="Yüksek", created_by=2),
                VirtualMachine(vm_name="OYAK-TEST-01", server_name="ESXi-Host-02", operating_system="Ubuntu 20.04 LTS", cpu_info="2 vCPU", ram_info="8 GB",  ip_address="192.168.1.104", last_update_date=today - timedelta(days=10), last_backup_date=today - timedelta(days=3), status="Kapalı",    risk_level="Orta",   created_by=2),
                VirtualMachine(vm_name="OYAK-BAK-01",  server_name="ESXi-Host-03", operating_system="Windows Server 2022", cpu_info="4 vCPU", ram_info="16 GB", ip_address="192.168.1.105", last_update_date=today - timedelta(days=2),  last_backup_date=today, status="Bakımda",   risk_level="Düşük",  created_by=2),
                VirtualMachine(vm_name="OYAK-MAIL-01", server_name="ESXi-Host-03", operating_system="Debian 11",           cpu_info="4 vCPU", ram_info="12 GB", ip_address="192.168.1.106", last_update_date=today - timedelta(days=3),  last_backup_date=today - timedelta(days=1), status="Çalışıyor", risk_level="Orta",   created_by=2),
            ]
            db.add_all(vms)
            db.commit()
            print("✅ Virtual Machines created")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed hatası: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
