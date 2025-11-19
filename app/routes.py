
from flask import Blueprint, request, jsonify, current_app, send_from_directory
from werkzeug.utils import secure_filename
import os
from . import db
from .models import Project, Client, Contact, Subscriber
from uuid import uuid4

bp = Blueprint('api', __name__)

# Security settings for uploads
ALLOWED_EXT = {'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB

def allowed(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXT

def generate_filename(original_filename):
    """Generate a safe filename using uuid while preserving extension."""
    filename = secure_filename(original_filename)
    if not filename or '.' not in filename:
        return None
    ext = filename.rsplit('.', 1)[1].lower()
    return f"{uuid4().hex}.{ext}"

def save_file(file):
    """Save uploaded file securely and return stored filename or raise ValueError."""
    if not file:
        return None
    filename = file.filename
    if filename == '':
        return None
    if not allowed(filename):
        raise ValueError("File type not allowed.")
    # Check content length if provided by header or use stream to check size
    file.stream.seek(0, os.SEEK_END)
    size = file.stream.tell()
    file.stream.seek(0)
    if size > MAX_FILE_SIZE:
        raise ValueError("File too large. Max 5MB allowed.")
    new_name = generate_filename(filename)
    if not new_name:
        raise ValueError("Invalid filename.")
    path = os.path.join(current_app.config['UPLOAD_FOLDER'], new_name)
    file.save(path)
    return new_name

@bp.route('/projects/add', methods=['POST'])
def add_project():
    try:
        name = request.form.get('name')
        description = request.form.get('description')
        file = request.files.get('image')
        filename = None
        if file:
            filename = save_file(file)
        project = Project(name=name, description=description, image=filename)
        db.session.add(project)
        db.session.commit()
        return jsonify({'message':'Project added','project':{'id':project.id,'name':project.name}})
    except ValueError as ve:
        return jsonify({'error': str(ve)}), 400
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/projects/all', methods=['GET'])
def get_projects():
    data = Project.query.all()
    return jsonify([{'id':p.id,'name':p.name,'description':p.description,'image':p.image} for p in data])

@bp.route('/clients/add', methods=['POST'])
def add_client():
    try:
        name = request.form.get('name')
        designation = request.form.get('designation')
        description = request.form.get('description')
        file = request.files.get('image')
        filename = None
        if file:
            filename = save_file(file)
        client = Client(name=name, designation=designation, description=description, image=filename)
        db.session.add(client)
        db.session.commit()
        return jsonify({'message':'Client added','client':{'id':client.id,'name':client.name}})
    except ValueError as ve:
        return jsonify({'error': str(ve)}), 400
    except Exception as e:
        return jsonify({'error': 'Internal server error'}), 500

@bp.route('/clients/all', methods=['GET'])
def get_clients():
    data = Client.query.all()
    return jsonify([{'id':c.id,'name':c.name,'designation':c.designation,'image':c.image} for c in data])

@bp.route('/contacts/add', methods=['POST'])
def add_contact():
    try:
        data = request.get_json() or request.form
        contact = Contact(name=data.get('name'), email=data.get('email'), message=data.get('message'))
        db.session.add(contact)
        db.session.commit()
        return jsonify({'message':'Contact saved'})
    except Exception as e:
        return jsonify({'error':'Internal server error'}),500

@bp.route('/contacts/all', methods=['GET'])
def get_contacts():
    data = Contact.query.all()
    return jsonify([{'id':c.id,'name':c.name,'email':c.email,'message':c.message} for c in data])

@bp.route('/subscribers/add', methods=['POST'])
def add_subscriber():
    try:
        data = request.get_json() or request.form
        email = data.get('email')
        if not email:
            return jsonify({'error':'email required'}), 400
        sub = Subscriber(email=email)
        db.session.add(sub)
        db.session.commit()
        return jsonify({'message':'Subscribed'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'error':'could not save'}),500

@bp.route('/subscribers/all', methods=['GET'])
def get_subscribers():
    data = Subscriber.query.all()
    return jsonify([{'id':s.id,'email':s.email} for s in data])

@bp.route('/uploads/<path:filename>')
def uploaded_file(filename):
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)
